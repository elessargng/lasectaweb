import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../../components/Button';
import { FORMAS_MANO } from '../../formasMano';
import { carpetaSilla, ESTILOS_MANO, ESTILOS_SILLA, SILLA_DEFECTO, type EstiloSilla } from '../../marcas';
import { EFECTOS } from '../efectos';
import { PALETA_DE_SERIE, problemasDeContraste } from '../paleta';
import type { ColorSkin, DefinicionSkin, EfectoPropio, EfectoSkin, Skin } from '../tipos';
import AjustesPropio from './AjustesPropio';
import { PROPIO_NUEVO } from './propioNuevo';
import { esArchivoFuente, FUENTES_SALA } from '../useAplicarSkin';
import { cambiarSkin, crearSkin } from './api';
import { CampoArchivo, CampoColor, CampoPorcentaje, CLASE_BOTON_PEQUENO, CLASE_CONTROL, Grupo } from './campos';
import VistaPreviaSkin from './VistaPreviaSkin';

/** Cómo se llama en el gestor cada color de la paleta. */
const NOMBRES_COLOR: Record<ColorSkin, string> = {
  fondo: 'Fondo',
  superficie: 'Paneles',
  superficieAlta: 'Paneles elevados',
  superficieMaxima: 'Paneles más elevados',
  texto: 'Texto',
  textoTenue: 'Texto tenue',
  borde: 'Bordes',
  acento: 'Acento',
  acentoClaro: 'Acento claro',
  acentoOscuro: 'Acento oscuro',
  contenedor: 'Fondo de lo destacado',
  grimorio: 'Grimorio',
  grimorioClaro: 'Grimorio claro',
  grimorioHondo: 'Grimorio hondo',
  peligro: 'Peligro',
  peligroClaro: 'Peligro claro',
  peligroHondo: 'Peligro hondo',
  peligroPalido: 'Peligro pálido',
  bueno: 'Equipo bueno',
  buenoClaro: 'Equipo bueno claro',
};

/** Los efectos de serie, con su nombre (los mismos que EFECTOS_SKIN en el servidor). */
const NOMBRES_EFECTO: Record<string, string> = {
  nieve: 'Nieve',
  lluvia: 'Lluvia',
  tormenta: 'Tormenta',
  niebla: 'Niebla',
  ascuas: 'Ascuas',
  luciernagas: 'Luciérnagas',
  hojas: 'Hojas',
  petalos: 'Pétalos',
  ceniza: 'Ceniza',
  polvoDorado: 'Polvo dorado',
  murcielagos: 'Murciélagos',
  polvoDoom: 'Polvo de Doom',
  humoOscuro: 'Humo oscuro',
  runas: 'Sellos arcanos',
  coposFractales: 'Copos fractales',
  chispazos: 'Chispazos',
};
const MAX_EFECTOS = 6;

const PARTES_FICHA: [keyof NonNullable<DefinicionSkin['ficha']>, string, string?][] = [
  ['anverso', 'Anverso', '/ficha.webp'],
  ['reverso', 'Reverso', '/ficha-reverso.webp'],
  ['reversoMuerta', 'Reverso de los muertos', '/ficha-reverso-muerta.webp'],
  ['marco', 'Marco encima de la ficha (PNG con transparencia)'],
  ['sudario', 'Sudario', '/sudario.webp'],
];
const ANGULOS_SILLA: [string, string][] = [
  ['arriba', 'De frente'],
  ['arriba-izquierda', 'Tres cuartos'],
  ['izquierda', 'De perfil'],
  ['abajo-izquierda', 'Tres cuartos por detrás'],
  ['abajo', 'De espaldas'],
];
const CAPAS_CIUDAD: [string, string][] = [
  ['cielo-dia', 'Cielo de día'],
  ['cielo-ocaso', 'Cielo al ocaso'],
  ['cielo-noche', 'Cielo de noche'],
  ['ciudad-dia', 'Ciudad de día'],
  ['ciudad-noche', 'Ciudad de noche'],
  ['luces-reloj', 'Luces de noche: la esfera del reloj'],
  ['luces-farol', 'Luces de noche: el farol'],
  ['luces-v1', 'Luces de noche: ventanas (1.ª tanda)'],
  ['luces-v2', 'Luces de noche: ventanas (2.ª tanda)'],
  ['luces-v3', 'Luces de noche: ventanas (3.ª tanda)'],
  ['sol', 'Sol'],
  ['luna', 'Luna'],
  ['nube-1', 'Nube 1'],
  ['nube-2', 'Nube 2'],
  ['nube-3', 'Nube 3'],
  ['cuervo', 'Cuervos (de noche): tira de 4 fotogramas del aleteo'],
  ['golondrina', 'Golondrinas (de día): tira de 4 fotogramas del aleteo'],
];
const SONIDOS: [keyof NonNullable<DefinicionSkin['sonidos']>, string, string][] = [
  ['gong', 'Gong', '/sonidos/gong.mp3'],
  ['voto', 'Cada voto', '/sonidos/voto.mp3'],
  ['sinVoto', 'Quien no vota', '/sonidos/sin-voto.mp3'],
  ['cuentaAtras', 'Cuenta atrás', '/sonidos/cuenta-atras.mp3'],
];

/** Quita lo vacío de una parte: si no queda nada, la parte entera desaparece. */
function limpia<T extends object>(o: T): T | undefined {
  const l = Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length === 0)),
  ) as T;
  return Object.keys(l).length ? l : undefined;
}

/** «MM-DD» ↔ el valor de un <input type="date"> (en un año bisiesto, para el 29 de febrero). */
const aFecha = (md: string | undefined) => (md ? `2000-${md}` : '');
const deFecha = (v: string) => v.slice(5);

/**
 * El formulario de una skin, por piezas, con la vista previa al lado. Al abrirlo, el
 * foco va a su título; al guardar, se avisa (y si el servidor no lo acepta, el motivo).
 */
const EditorSkin = ({
  skin,
  token,
  onGuardada,
  onCerrar,
}: {
  skin: Skin | null;
  token: string;
  onGuardada: (s: Skin, nueva: boolean) => void;
  onCerrar: () => void;
}) => {
  const id = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const [nombre, setNombre] = useState(skin?.nombre ?? '');
  const [publicada, setPublicada] = useState(skin?.publicada ?? false);
  const [d, setD] = useState<DefinicionSkin>(skin?.definicion ?? {});
  const [noche, setNoche] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [errorNombre, setErrorNombre] = useState('');
  const nombreRef = useRef<HTMLInputElement>(null);
  const efectoNuevo = useRef<HTMLSelectElement>(null);
  const anadirEfecto = useRef<HTMLButtonElement>(null);
  const [enfocarEfecto, setEnfocarEfecto] = useState(false);

  useEffect(() => titulo.current?.focus(), []);
  useEffect(() => {
    if (enfocarEfecto) {
      efectoNuevo.current?.focus();
      setEnfocarEfecto(false);
    }
  }, [enfocarEfecto]);

  /** Cambia una parte de la definición (la limpia: lo vacío no se guarda). */
  const parte = <K extends keyof DefinicionSkin>(clave: K, valor: DefinicionSkin[K] | undefined) =>
    setD((antes) => {
      const limpio = valor && typeof valor === 'object' && !Array.isArray(valor) ? limpia(valor) : valor;
      const nuevo = { ...antes, [clave]: limpio };
      if (limpio === undefined || (Array.isArray(limpio) && limpio.length === 0)) delete nuevo[clave];
      return nuevo;
    });

  // La silla: una de las de serie (plaza.silla) o una propia (plaza.sillas, por ángulos). Al
  // cambiar a una de serie, las imágenes propias se apartan (y vuelven si se elige otra vez la propia)
  const [sillaPropia, setSillaPropia] = useState(Object.keys(skin?.definicion.plaza?.sillas ?? {}).length > 0);
  const sillasApartadas = useRef<Record<string, string> | undefined>(undefined);
  const elegirSilla = (valor: string) => {
    if (valor === 'propia') {
      setSillaPropia(true);
      parte('plaza', { ...d.plaza, silla: undefined, sillas: d.plaza?.sillas ?? sillasApartadas.current });
    } else {
      if (sillaPropia) sillasApartadas.current = d.plaza?.sillas;
      setSillaPropia(false);
      parte('plaza', { ...d.plaza, silla: valor || undefined, sillas: undefined });
    }
  };

  // La mano, igual: una de las de la sala para todos o una propia (sus gestos, apartados al cambiar)
  const [manoPropia, setManoPropia] = useState(Object.keys(skin?.definicion.manos ?? {}).length > 0);
  const manosApartadas = useRef<Record<string, string> | undefined>(undefined);
  const elegirMano = (valor: string) => {
    if (valor === 'propia') {
      setManoPropia(true);
      parte('mano', undefined);
      parte('manos', d.manos ?? manosApartadas.current);
    } else {
      if (manoPropia) manosApartadas.current = d.manos;
      setManoPropia(false);
      parte('mano', valor || undefined);
      parte('manos', undefined);
    }
  };

  const problemas = problemasDeContraste(d.paleta ?? {});
  const idContraste = `${id}-contraste`;

  const guardar = async () => {
    setError('');
    setErrorNombre('');
    if (!nombre.trim()) {
      setErrorNombre('La skin necesita un nombre.');
      nombreRef.current?.focus();
      return;
    }
    setGuardando(true);
    try {
      let guardada: Skin;
      if (skin) guardada = await cambiarSkin(token, skin.id, { nombre, definicion: sinFondoVacio(d), publicada });
      else {
        guardada = await crearSkin(token, nombre, sinFondoVacio(d));
        if (publicada) guardada = await cambiarSkin(token, guardada.id, { publicada: true });
      }
      onGuardada(guardada, !skin);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la skin.');
    } finally {
      setGuardando(false);
    }
  };

  const efectos = d.efectos ?? [];
  const cambiarEfecto = (i: number, cambio: Partial<EfectoSkin>) =>
    parte(
      'efectos',
      efectos.map((e, j) => (j === i ? { ...e, ...cambio } : e)),
    );

  const fuente = (clave: 'titulos' | 'rotulos', etiqueta: string) => {
    const valor = d.fuentes?.[clave];
    const eleccion = esArchivoFuente(valor) ? 'subida' : (valor ?? '');
    const idSel = `${id}-fuente-${clave}`;
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor={idSel} className="text-sm text-on-surface min-w-40">
            {etiqueta}
          </label>
          <select
            id={idSel}
            className={CLASE_CONTROL}
            value={eleccion}
            onChange={(e) => parte('fuentes', { ...d.fuentes, [clave]: e.target.value === 'subida' ? undefined : e.target.value || undefined })}
          >
            <option value="">Como siempre</option>
            {FUENTES_SALA.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
            <option value="subida">Una subida (WOFF2, TTF u OTF)</option>
          </select>
        </div>
        {(eleccion === 'subida' || esArchivoFuente(valor)) && (
          <CampoArchivo
            etiqueta={`Archivo de la fuente de ${etiqueta.toLowerCase()}`}
            valor={esArchivoFuente(valor) ? valor : undefined}
            tipos={['fuente']}
            token={token}
            onCambio={(u) => parte('fuentes', { ...d.fuentes, [clave]: u })}
          />
        )}
      </div>
    );
  };

  return (
    <section aria-labelledby={`${id}-titulo`} className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h3 id={`${id}-titulo`} ref={titulo} tabIndex={-1} className="text-xl font-display text-on-surface focus:outline-none">
          {skin ? `Editar «${skin.nombre}»` : 'Nueva skin'}
        </h3>
        <button type="button" className={CLASE_BOTON_PEQUENO} onClick={onCerrar}>
          Volver a la lista
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
        <form
          className="flex flex-col gap-6 order-2 lg:order-1"
          onSubmit={(e) => {
            e.preventDefault();
            void guardar();
          }}
          noValidate
        >
          <Grupo leyenda="La skin">
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-nombre`} className="text-sm text-on-surface">
                Nombre
              </label>
              <input
                id={`${id}-nombre`}
                ref={nombreRef}
                className={CLASE_CONTROL}
                value={nombre}
                maxLength={60}
                onChange={(e) => setNombre(e.target.value)}
                aria-invalid={!!errorNombre || undefined}
                aria-describedby={errorNombre ? `${id}-error-nombre` : undefined}
              />
              {errorNombre && (
                <p id={`${id}-error-nombre`} className="text-sm text-blood-bright">
                  {errorNombre}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-descripcion`} className="text-sm text-on-surface">
                Descripción
              </label>
              <textarea
                id={`${id}-descripcion`}
                className={CLASE_CONTROL}
                rows={2}
                maxLength={300}
                value={d.descripcion ?? ''}
                onChange={(e) => parte('descripcion', e.target.value || undefined)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <input type="checkbox" className="accent-theme-main h-4 w-4" checked={publicada} onChange={(e) => setPublicada(e.target.checked)} />
              Publicada (el narrador puede ponerla en la sala)
            </label>
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <input
                type="checkbox"
                className="accent-theme-main h-4 w-4"
                checked={!!d.temporada}
                onChange={(e) => parte('temporada', e.target.checked ? { desde: '12-01', hasta: '12-31' } : undefined)}
              />
              De temporada (se pone sola esos días si está publicada)
            </label>
            {d.temporada && (
              <div className="flex gap-4 flex-wrap">
                {(['desde', 'hasta'] as const).map((k) => (
                  <div key={k} className="flex flex-col gap-1">
                    <label htmlFor={`${id}-${k}`} className="text-sm text-on-surface">
                      {k === 'desde' ? 'Desde' : 'Hasta'} (el año no cuenta)
                    </label>
                    <input
                      id={`${id}-${k}`}
                      type="date"
                      min="2000-01-01"
                      max="2000-12-31"
                      className={CLASE_CONTROL}
                      value={aFecha(d.temporada?.[k])}
                      onChange={(e) => e.target.value && parte('temporada', { ...d.temporada!, [k]: deFecha(e.target.value) })}
                    />
                  </div>
                ))}
              </div>
            )}
          </Grupo>

          <Grupo leyenda="Paleta" ayuda="Los colores que no cambies se quedan como siempre. El texto tiene que leerse bien sobre el fondo y los paneles.">
            {problemas.length > 0 && (
              <ul id={idContraste} className="text-sm text-blood-bright list-disc pl-5">
                {problemas.map((pr) => (
                  <li key={pr.mensaje}>{pr.mensaje}</li>
                ))}
              </ul>
            )}
            <div className="grid grid-cols-1 gap-3">
              {(Object.keys(NOMBRES_COLOR) as ColorSkin[]).map((c) => {
                const malo = problemas.some((pr) => pr.texto === c);
                return (
                  <CampoColor
                    key={c}
                    etiqueta={NOMBRES_COLOR[c]}
                    valor={d.paleta?.[c]}
                    deSerie={PALETA_DE_SERIE[c]}
                    onCambio={(v) => parte('paleta', { ...d.paleta, [c]: v })}
                    invalido={malo}
                    describe={malo ? idContraste : undefined}
                  />
                );
              })}
            </div>
          </Grupo>

          <Grupo leyenda="Fuentes">
            {fuente('titulos', 'Títulos')}
            {fuente('rotulos', 'Rótulos y botones')}
          </Grupo>

          <Grupo leyenda="Fondo">
            <div className="flex items-center gap-3 flex-wrap">
              <label htmlFor={`${id}-fondo-tipo`} className="text-sm text-on-surface min-w-40">
                Tipo de fondo
              </label>
              <select
                id={`${id}-fondo-tipo`}
                className={CLASE_CONTROL}
                value={d.fondo ? d.fondo.tipo : ''}
                onChange={(e) => {
                  const tipo = e.target.value as '' | 'imagen' | 'video';
                  // Cambiar de tipo deja el archivo vacío: hay que subir el nuevo
                  parte('fondo', tipo ? { tipo, url: '', velo: d.fondo?.velo } : undefined);
                }}
              >
                <option value="">Como siempre</option>
                <option value="imagen">Imagen (también animada)</option>
                <option value="video">Vídeo en bucle</option>
              </select>
            </div>
            {d.fondo && (
              <>
                <CampoArchivo
                  etiqueta={d.fondo.tipo === 'video' ? 'Vídeo del fondo' : 'Imagen del fondo'}
                  valor={d.fondo.url || undefined}
                  deSerie={d.fondo.tipo === 'imagen' ? '/fondos/la-secta.webp' : undefined}
                  tipos={[d.fondo.tipo]}
                  token={token}
                  onCambio={(u) => setD((a) => ({ ...a, fondo: { ...a.fondo!, url: u ?? '' } }))}
                />
                {d.fondo.tipo === 'video' && (
                  <CampoArchivo
                    etiqueta="Fotograma fijo (con menos movimiento)"
                    valor={d.fondo.poster}
                    tipos={['imagen']}
                    token={token}
                    onCambio={(u) => setD((a) => ({ ...a, fondo: limpia({ ...a.fondo!, poster: u }) }))}
                  />
                )}
                <CampoPorcentaje
                  etiqueta="Velo oscuro"
                  valor={d.fondo.velo ?? 0.35}
                  onCambio={(v) => setD((a) => ({ ...a, fondo: { ...a.fondo!, velo: v } }))}
                />
                {!d.fondo.url && <p className="text-sm text-on-surface-muted">Sin archivo, el fondo no se guarda.</p>}
              </>
            )}
          </Grupo>

          <Grupo leyenda="Efectos" ayuda={`Capas entre el fondo y la plaza (como mucho ${MAX_EFECTOS}). Con menos movimiento no se ven.`}>
            {efectos.map((e, i) => (
              <div key={i} role="group" aria-label={`Efecto ${i + 1}`} className="flex flex-col gap-3 border-l-2 border-outline-ghost pl-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <label htmlFor={`${id}-efecto-${i}`} className="text-sm text-on-surface">
                    Efecto
                  </label>
                  <select
                    id={`${id}-efecto-${i}`}
                    ref={i === efectos.length - 1 ? efectoNuevo : undefined}
                    className={CLASE_CONTROL}
                    value={e.efecto}
                    onChange={(ev) =>
                      cambiarEfecto(i, {
                        efecto: ev.target.value,
                        colores: undefined,
                        // El propio empieza con sus ajustes de partida (y vuelve con los suyos si ya los tenía)
                        propio: ev.target.value === 'propio' ? (e.propio ?? PROPIO_NUEVO) : undefined,
                      })
                    }
                  >
                    {Object.keys(EFECTOS).map((k) => (
                      <option key={k} value={k}>
                        {NOMBRES_EFECTO[k] ?? k}
                      </option>
                    ))}
                    <option value="propio">Propio (con tus imágenes)</option>
                  </select>
                  <label htmlFor={`${id}-cuando-${i}`} className="text-sm text-on-surface">
                    Cuándo
                  </label>
                  <select
                    id={`${id}-cuando-${i}`}
                    className={CLASE_CONTROL}
                    value={e.cuando}
                    onChange={(ev) => cambiarEfecto(i, { cuando: ev.target.value as EfectoSkin['cuando'] })}
                  >
                    <option value="siempre">Siempre</option>
                    <option value="dia">De día</option>
                    <option value="noche">De noche</option>
                  </select>
                  <button
                    type="button"
                    className={CLASE_BOTON_PEQUENO}
                    onClick={() => {
                      parte('efectos', efectos.filter((_, j) => j !== i));
                      // El foco, al botón de añadir (sigue ahí: al quitar uno, ya no está el tope)
                      requestAnimationFrame(() => anadirEfecto.current?.focus());
                    }}
                  >
                    Quitar efecto
                  </button>
                </div>
                <CampoPorcentaje etiqueta="Intensidad" valor={e.intensidad} onCambio={(v) => cambiarEfecto(i, { intensidad: v })} />
                {e.efecto === 'propio' ? (
                  <AjustesPropio
                    numero={i + 1}
                    propio={e.propio ?? PROPIO_NUEVO}
                    token={token}
                    onCambio={(propio: EfectoPropio) => cambiarEfecto(i, { propio })}
                  />
                ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-on-surface">Colores:</span>
                  {(e.colores ?? []).map((c, k) => (
                    <span key={k} className="flex items-center gap-1">
                      <input
                        type="color"
                        value={c}
                        aria-label={`Color ${k + 1}`}
                        onChange={(ev) => cambiarEfecto(i, { colores: e.colores!.map((x, n) => (n === k ? ev.target.value : x)) })}
                        className="h-8 w-10 cursor-pointer rounded border border-outline-ghost bg-surface p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
                      />
                      <button
                        type="button"
                        className={CLASE_BOTON_PEQUENO}
                        aria-label={`Quitar el color ${k + 1}`}
                        onClick={() => {
                          const resto = e.colores!.filter((_, n) => n !== k);
                          cambiarEfecto(i, { colores: resto.length ? resto : undefined });
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {!e.colores?.length && <span className="text-xs text-on-surface-muted">los suyos</span>}
                  {(e.colores?.length ?? 0) < 4 && (
                    <button
                      type="button"
                      className={CLASE_BOTON_PEQUENO}
                      onClick={() => cambiarEfecto(i, { colores: [...(e.colores ?? []), EFECTOS[e.efecto]?.colores[0] ?? '#ffffff'] })}
                    >
                      Añadir color
                    </button>
                  )}
                </div>
                )}
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <input
                type="checkbox"
                checked={!!d.sinCielo}
                onChange={(ev) => parte('sinCielo', ev.target.checked || undefined)}
                aria-describedby={`${id}-sin-cielo-ayuda`}
                className="h-4 w-4 accent-theme-main focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main"
              />
              Quitar el cielo estrellado de la noche
            </label>
            <p id={`${id}-sin-cielo-ayuda`} className="-mt-2 text-xs text-on-surface-muted">
              El de la sala, que cada uno puede tener en Preferencias. Quitándolo, de noche solo se ven los efectos de la skin.
            </p>
            {efectos.length < MAX_EFECTOS && (
              <button
                ref={anadirEfecto}
                type="button"
                className={`${CLASE_BOTON_PEQUENO} self-start`}
                onClick={() => {
                  parte('efectos', [...efectos, { efecto: 'nieve', intensidad: 0.6, cuando: 'siempre' }]);
                  setEnfocarEfecto(true);
                }}
              >
                Añadir efecto
              </button>
            )}
          </Grupo>

          <Grupo leyenda="Resplandor" ayuda="Un velo de color sobre el fondo, más fuerte en el centro.">
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <input
                type="checkbox"
                className="accent-theme-main h-4 w-4"
                checked={!!d.resplandor}
                onChange={(e) => parte('resplandor', e.target.checked ? { color: d.paleta?.acento ?? PALETA_DE_SERIE.acento, intensidad: 0.35, latido: true } : undefined)}
              />
              Con resplandor
            </label>
            {d.resplandor && (
              <>
                <CampoColor
                  etiqueta="Color del resplandor"
                  valor={d.resplandor.color}
                  deSerie={d.resplandor.color}
                  onCambio={(v) => v && parte('resplandor', { ...d.resplandor!, color: v })}
                />
                <CampoPorcentaje etiqueta="Intensidad" valor={d.resplandor.intensidad} onCambio={(v) => parte('resplandor', { ...d.resplandor!, intensidad: v })} />
                <label className="flex items-center gap-2 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    className="accent-theme-main h-4 w-4"
                    checked={d.resplandor.latido}
                    onChange={(e) => parte('resplandor', { ...d.resplandor!, latido: e.target.checked })}
                  />
                  Late despacio (fijo con menos movimiento)
                </label>
              </>
            )}
          </Grupo>

          <Grupo leyenda="Fichas">
            {PARTES_FICHA.map(([k, etiqueta, deSerie]) => (
              <CampoArchivo key={k} etiqueta={etiqueta} valor={d.ficha?.[k]} deSerie={deSerie} tipos={['imagen']} token={token} onCambio={(u) => parte('ficha', { ...d.ficha, [k]: u })} />
            ))}
          </Grupo>

          <Grupo leyenda="Cámaras">
            <CampoArchivo
              etiqueta="Marco (se estira sin deformar las esquinas)"
              valor={d.camara?.marco}
              tipos={['imagen']}
              token={token}
              onCambio={(u) => parte('camara', { ...d.camara, marco: u })}
            />
            {d.camara?.marco && (
              <div className="flex gap-4 flex-wrap">
                {(
                  [
                    ['corte', 'Esquinas del marco (px de la imagen)', 30, 1, 200],
                    ['grosor', 'Grosor en pantalla (px)', 8, 1, 40],
                  ] as const
                ).map(([k, etiqueta, defecto, min, max]) => (
                  <div key={k} className="flex flex-col gap-1">
                    <label htmlFor={`${id}-camara-${k}`} className="text-sm text-on-surface">
                      {etiqueta}
                    </label>
                    <input
                      id={`${id}-camara-${k}`}
                      type="number"
                      min={min}
                      max={max}
                      className={`${CLASE_CONTROL} w-28`}
                      value={d.camara?.[k] ?? defecto}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (n >= min && n <= max) parte('camara', { ...d.camara, [k]: n });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
            <CampoColor etiqueta="Borde" valor={d.camara?.borde} deSerie={d.paleta?.acento ?? PALETA_DE_SERIE.acento} onCambio={(v) => parte('camara', { ...d.camara, borde: v })} />
            <CampoColor etiqueta="Aro al hablar" valor={d.camara?.aro} deSerie={PALETA_DE_SERIE.grimorioClaro} onCambio={(v) => parte('camara', { ...d.camara, aro: v })} />
          </Grupo>

          <Grupo leyenda="Plaza">
            <div className="flex items-center gap-3 flex-wrap">
              <label htmlFor={`${id}-silla`} className="text-sm text-on-surface min-w-40">
                Silla de los asientos libres
              </label>
              <select
                id={`${id}-silla`}
                className={CLASE_CONTROL}
                value={sillaPropia ? 'propia' : (d.plaza?.silla ?? '')}
                onChange={(e) => elegirSilla(e.target.value)}
                aria-describedby={`${id}-silla-ayuda`}
              >
                <option value="">La que elija cada uno</option>
                {ESTILOS_SILLA.filter((s) => s.id !== 'azar').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
                <option value="propia">Una propia (subida)</option>
              </select>
              <p id={`${id}-silla-ayuda`} className="basis-full text-xs text-on-surface-muted">
                {sillaPropia
                  ? 'Una imagen por ángulo, mirando a la derecha (las de la derecha salen en espejo). Los ángulos que falten salen de la silla que elija cada uno.'
                  : 'Una de las de la sala para todos, o una propia con sus imágenes.'}
              </p>
            </div>
            {sillaPropia &&
              ANGULOS_SILLA.map(([k, etiqueta]) => (
                <CampoArchivo
                  key={k}
                  etiqueta={`Silla: ${etiqueta.toLowerCase()}`}
                  valor={d.plaza?.sillas?.[k]}
                  deSerie={`${carpetaSilla(SILLA_DEFECTO as EstiloSilla)}${k}.webp`}
                  tipos={['imagen']}
                  token={token}
                  onCambio={(u) => parte('plaza', { ...d.plaza, sillas: limpia({ ...d.plaza?.sillas, [k]: u }) as Record<string, string> | undefined })}
                />
              ))}
            <CampoColor etiqueta="Halo de la plaza" valor={d.plaza?.halo} deSerie={d.paleta?.acento ?? PALETA_DE_SERIE.acento} onCambio={(v) => parte('plaza', { ...d.plaza, halo: v })} />
            <Grupo leyenda="Ciudad del centro" ayuda="Cada capa sustituye a la de siempre, al mismo tamaño. Las luces encajan al píxel sobre la ciudad de noche: mejor hacerlas a partir de las de siempre.">
              {CAPAS_CIUDAD.map(([k, etiqueta]) => (
                <CampoArchivo
                  key={k}
                  etiqueta={etiqueta}
                  valor={d.plaza?.ciudad?.[k]}
                  deSerie={`/ciudad/${k}.webp`}
                  tipos={['imagen']}
                  token={token}
                  onCambio={(u) => parte('plaza', { ...d.plaza, ciudad: limpia({ ...d.plaza?.ciudad, [k]: u }) as Record<string, string> | undefined })}
                />
              ))}
            </Grupo>
          </Grupo>

          <Grupo leyenda="Velas y manos">
            <CampoColor
              etiqueta="Cera de las velas"
              valor={d.vela?.cera}
              deSerie="#15131a"
              onCambio={(v) => parte('vela', { ...d.vela, cera: v })}
            />
            <CampoColor
              etiqueta="Llama de las velas"
              valor={d.vela?.llama}
              deSerie="#f2a33a"
              onCambio={(v) => parte('vela', { ...d.vela, llama: v })}
            />
            <div className="flex items-center gap-3 flex-wrap">
              <label htmlFor={`${id}-mano`} className="text-sm text-on-surface min-w-40">
                Mano levantada
              </label>
              <select
                id={`${id}-mano`}
                className={CLASE_CONTROL}
                value={manoPropia ? 'propia' : (d.mano ?? '')}
                onChange={(e) => elegirMano(e.target.value)}
                aria-describedby={`${id}-mano-ayuda`}
              >
                <option value="">La que elija cada uno</option>
                {ESTILOS_MANO.filter((m) => m.id !== 'azar').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
                <option value="propia">Una propia (subida)</option>
              </select>
              <p id={`${id}-mano-ayuda`} className="basis-full text-xs text-on-surface-muted">
                {manoPropia
                  ? 'Una imagen por gesto, cuadrada y con fondo transparente. Los gestos que falten salen de la mano que elija cada uno.'
                  : 'Si eliges una, quien ve la skin ve todas las manos así. También puede ser una propia, con sus imágenes.'}
              </p>
            </div>
            {manoPropia &&
              FORMAS_MANO.map(({ forma, nombre }) => (
                <CampoArchivo
                  key={forma}
                  etiqueta={`Mano: ${nombre.toLowerCase()}`}
                  valor={d.manos?.[forma]}
                  deSerie={`/manos/defecto/${forma}.webp`}
                  tipos={['imagen']}
                  token={token}
                  onCambio={(u) => parte('manos', limpia({ ...d.manos, [forma]: u }) as Record<string, string> | undefined)}
                />
              ))}
          </Grupo>

          <Grupo leyenda="Sonidos">
            <p className="text-sm text-on-surface-muted">
              El ambiente suena en bucle. Si hay uno de día o de noche, en esa fase sustituye al de siempre.
            </p>
            {(
              [
                ['ambiente', 'Ambiente (siempre)'],
                ['ambienteDia', 'Ambiente de día'],
                ['ambienteNoche', 'Ambiente de noche'],
              ] as const
            ).map(([k, etiqueta]) => (
              <CampoArchivo
                key={k}
                etiqueta={etiqueta}
                valor={d.sonidos?.[k]}
                tipos={['audio']}
                token={token}
                onCambio={(u) => parte('sonidos', { ...d.sonidos, [k]: u })}
              />
            ))}
            {(d.sonidos?.ambiente || d.sonidos?.ambienteDia || d.sonidos?.ambienteNoche) && (
              <CampoPorcentaje etiqueta="Volumen del ambiente" valor={d.sonidos.volumen ?? 0.5} onCambio={(v) => parte('sonidos', { ...d.sonidos, volumen: v })} />
            )}
            {SONIDOS.map(([k, etiqueta, deSerie]) => (
              <CampoArchivo key={k} etiqueta={etiqueta} valor={d.sonidos?.[k] as string | undefined} deSerie={deSerie} tipos={['audio']} token={token} onCambio={(u) => parte('sonidos', { ...d.sonidos, [k]: u })} />
            ))}
          </Grupo>

          <div className="flex flex-col gap-3">
            {error && (
              <p role="alert" className="text-sm text-blood-bright border border-blood/50 bg-blood/10 rounded p-3">
                {error}
              </p>
            )}
            <div className="flex gap-3 flex-wrap">
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando…' : skin ? 'Guardar cambios' : 'Crear la skin'}
              </Button>
              <Button variant="secondary" onClick={onCerrar}>
                Cancelar
              </Button>
            </div>
          </div>
        </form>

        <div className="order-1 lg:order-2 lg:sticky lg:top-24 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-ui text-sm uppercase tracking-wider text-theme-main">Vista previa</p>
            <button type="button" className={CLASE_BOTON_PEQUENO} aria-pressed={noche} onClick={() => setNoche((n) => !n)}>
              De noche
            </button>
          </div>
          <VistaPreviaSkin definicion={sinFondoVacio(d)} nombre={nombre} noche={noche} />
        </div>
      </div>
    </section>
  );
};

/** La definición sin un fondo a medias (elegido el tipo pero sin archivo). */
function sinFondoVacio(d: DefinicionSkin): DefinicionSkin {
  if (d.fondo && !d.fondo.url) {
    const resto = { ...d };
    delete resto.fondo;
    return resto;
  }
  return d;
}

export default EditorSkin;
