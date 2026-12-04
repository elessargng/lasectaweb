#!/usr/bin/env bash
# Despliegue en el VPS: la web (backend-web), Clocktower online (backend-botc), LiveKit y el cliente.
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

main() {
  echo "==> Actualizando código"
  cd "$APP"
  git pull

  echo "==> Preparando el entorno"
  trasladar

  echo "==> Backends (web y Clocktower online)"
  cd "$APP"
  npm ci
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

  echo "==> Streaming (LiveKit)"
  if grep -q '^LIVEKIT_API_KEY=.\+' "$ENV_FILE"; then
    docker compose --env-file "$ENV_FILE" -f "$APP/deploy/livekit/docker-compose.yml" up -d --remove-orphans
    espera http://127.0.0.1:7880 && echo "LiveKit OK" || { echo "LiveKit no responde"; exit 1; }
  else
    echo "Sin LIVEKIT_API_KEY en $ENV_FILE: la sala funcionará sin cámaras ni micrófonos"
  fi

  echo "==> Frontend"
  cd "$APP/client"
  npm ci
  npm run build

  echo "==> Despliegue terminado"
  pm2 status
}

main "$@"
