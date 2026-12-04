#!/usr/bin/env bash
# Despliegue en el VPS: la web (backend-web), Clocktower online (backend-botc), LiveKit y el cliente.
#
#   ./despliegue.sh             solo lo que ha cambiado con el git pull (si es solo el cliente,
#                               no se tocan los servidores)
#   ./despliegue.sh cliente     solo el cliente (por ejemplo, tras cambiar una VITE_ del .env)
#   ./despliegue.sh servidores  solo los servidores
#   ./despliegue.sh todo        todo, haya cambiado o no
#
# Todo va dentro de main(), que bash lee entera antes de empezar: así git pull puede
# cambiar este archivo sin estropear la ejecución en curso.
set -euo pipefail   # se para en cuanto un comando falla

APP=/var/www/lasectaweb
ENV_FILE="$APP/.env"

# El valor de una variable del .env (vacío si no está).
valor() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -n1 | cut -d= -f2- | tr -d '"'"'"' \r' || true; }

# Espera hasta 30 s a que responda una dirección.
espera() {
  for _ in $(seq 1 30); do
    curl -fs "$1" >/dev/null && return 0
    sleep 1
  done
  return 1
}

# Lo que antes vivía en server/ y no está en git (el .env, las subidas y quizá la base),
# a donde lo buscan ahora los servidores. Solo hace algo la primera vez.
trasladar() {
  if [ ! -f "$ENV_FILE" ] && [ -f "$APP/server/.env" ]; then
    echo "    .env: de server/ a la raíz"
    mv "$APP/server/.env" "$ENV_FILE"
  fi
  [ -f "$ENV_FILE" ] || { echo "No hay .env en $APP"; exit 1; }

  # Las rutas relativas lo eran a server/ y ahora lo serían a backend-web/: mejor absolutas.
  for var in DATABASE_FILE UPLOAD_DIR LIBRARY_STORAGE_PATH; do
    v="$(valor "$var")"
    if [ -n "$v" ] && [ "${v#/}" = "$v" ]; then
      echo "$var es una ruta relativa ($v): ponla absoluta en $ENV_FILE y vuelve a lanzar el despliegue."
      exit 1
    fi
  done

  # El cliente tiene que saber dónde está Clocktower online (ver deploy/nginx-botc.conf).
  if [ -z "$(valor VITE_BOTC_API_URL)" ]; then
    echo "Falta VITE_BOTC_API_URL en $ENV_FILE (por ejemplo /botc/api, con deploy/nginx-botc.conf en nginx)."
    exit 1
  fi

  # Las subidas (fotos, personajes, Biblioteca...), de server/uploads a backend-web/uploads,
  # sin pisar nada; la carpeta vieja se queda renombrada por si acaso.
  if [ -z "$(valor UPLOAD_DIR)" ] && [ -d "$APP/server/uploads" ]; then
    echo "    uploads: de server/ a backend-web/"
    mkdir -p "$APP/backend-web/uploads"
    cp -an "$APP/server/uploads/." "$APP/backend-web/uploads/"
    mv "$APP/server/uploads" "$APP/server/uploads.trasladado-$(date +%Y%m%d%H%M%S)"
  fi
}

# La base de la web, si estaba en server/ (sin DATABASE_FILE): a la raíz, donde la busca
# ahora. Con el servidor viejo parado, para que no escriba mientras se mueve.
trasladar_base() {
  if [ -z "$(valor DATABASE_FILE)" ] && [ ! -f "$APP/database.sqlite" ] && [ -f "$APP/server/database.sqlite" ]; then
    echo "    database.sqlite: de server/ a la raíz"
    for f in "$APP"/server/database.sqlite "$APP"/server/database.sqlite-wal "$APP"/server/database.sqlite-shm; do
      if [ -f "$f" ]; then mv "$f" "$APP/"; fi
    done
  fi
}

# Si ha cambiado alguno de esos archivos o carpetas desde el último despliegue.
cambio() {
  local ruta
  for ruta in "$@"; do
    grep -q "^$ruta" <<<"$CAMBIOS" && return 0
  done
  return 1
}

# Instala las dependencias con npm ci solo si cambiaron (o si aún no están): es lo más lento.
instalar() {
  local carpeta="$1"; shift
  if [ "$MODO" = todo ] || [ ! -d "$carpeta/node_modules" ] || cambio "$@"; then
    (cd "$carpeta" && npm ci)
  else
    echo "    Dependencias sin cambios: no se reinstalan"
  fi
}

servidores() {
  echo "==> Backends (web y Clocktower online)"
  instalar "$APP" package.json package-lock.json
  cd "$APP"
  npm run build -w backend-comun -w backend-web -w backend-botc

  if pm2 describe lasecta-botc >/dev/null 2>&1; then
    pm2 restart "$APP/deploy/ecosystem.config.js" --update-env
  else
    # La primera vez: fuera el proceso viejo (arrancaba desde server/) y arrancan los dos nuevos
    pm2 delete lasecta-backend >/dev/null 2>&1 || true
    trasladar_base
    pm2 start "$APP/deploy/ecosystem.config.js"
  fi
  pm2 save

  PUERTO_WEB="$(valor PORT)";       PUERTO_WEB="${PUERTO_WEB:-5000}"
  PUERTO_BOTC="$(valor BOTC_PORT)"; PUERTO_BOTC="${PUERTO_BOTC:-5010}"
  espera "http://127.0.0.1:$PUERTO_WEB/api/openapi.json" && echo "Web OK" || { echo "La web no responde (pm2 logs lasecta-backend)"; exit 1; }
  espera "http://127.0.0.1:$PUERTO_BOTC/api/openapi.json" && echo "Clocktower online OK" || { echo "Clocktower online no responde (pm2 logs lasecta-botc)"; exit 1; }
}

livekit() {
  echo "==> Streaming (LiveKit)"
  if grep -q '^LIVEKIT_API_KEY=.\+' "$ENV_FILE"; then
    docker compose --env-file "$ENV_FILE" -f "$APP/deploy/livekit/docker-compose.yml" up -d --remove-orphans
    espera http://127.0.0.1:7880 && echo "LiveKit OK" || { echo "LiveKit no responde"; exit 1; }
  else
    echo "Sin LIVEKIT_API_KEY en $ENV_FILE: la sala funcionará sin cámaras ni micrófonos"
  fi
}

cliente() {
  echo "==> Frontend"
  instalar "$APP/client" client/package.json client/package-lock.json
  cd "$APP/client"
  npm run build
}

main() {
  MODO="${1:-auto}"
  case "$MODO" in
    auto|cliente|servidores|todo) ;;
    *) echo "Uso: ./despliegue.sh [cliente|servidores|todo]"; exit 1 ;;
  esac

  echo "==> Actualizando código"
  cd "$APP"
  local antes
  antes="$(git rev-parse HEAD)"
  git pull
  CAMBIOS="$(git diff --name-only "$antes" HEAD)"

  echo "==> Preparando el entorno"
  trasladar

  local hacer_servidores=false hacer_livekit=false hacer_cliente=false
  case "$MODO" in
    todo) hacer_servidores=true; hacer_livekit=true; hacer_cliente=true ;;
    servidores) hacer_servidores=true ;;
    cliente) hacer_cliente=true ;;
    auto)
      if [ -z "$CAMBIOS" ]; then
        echo "No hay nada nuevo que desplegar (./despliegue.sh todo para hacerlo igualmente)."
        exit 0
      fi
      if cambio backend- package.json package-lock.json deploy/ecosystem; then hacer_servidores=true; fi
      if cambio deploy/livekit/; then hacer_livekit=true; fi
      if cambio client/; then hacer_cliente=true; fi
      ;;
  esac

  # Con if y no con && / ||: dentro de esas listas, set -e no pararía si algo falla
  if $hacer_servidores; then servidores; else echo "==> Servidores: sin cambios, no se reinician"; fi
  if $hacer_livekit; then livekit; fi
  if $hacer_cliente; then cliente; else echo "==> Frontend: sin cambios"; fi

  echo "==> Despliegue terminado"
  pm2 status
}

main "$@"
