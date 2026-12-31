import { MessagesSquare, SendHorizontal, Users } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { urlDelServidor } from '../../../utils/api';
import IconoVentana from '../IconoVentana';
import { paletaDeSerie } from '../paleta';
import type { DefinicionSkin, TextoVentana, TipoRepartoSkin, VentanasSkin } from '../tipos';
import { useFuentesVentanas } from '../useAplicarSkin';
import { VentanasSkinContexto, ventanasDeSkin } from '../ventanas';

/** Los colores de cada tipo si la skin no dice otros (los de las tarjetas de siempre). */
const TIPOS: { clave: TipoRepartoSkin; nombre: string; numero: number; color: string; hondo: string; tinta: string }[] = [
  { clave: 'aldeanos', nombre: 'Aldeanos', numero: 5, color: '#2f6fb3', hondo: '#10294a', tinta: '#9cc8f2' },
  { clave: 'forasteros', nombre: 'Forasteros', numero: 0, color: '#2f8f86', hondo: '#0f3330', tinta: '#8fd9cf' },
  { clave: 'esbirros', nombre: 'Esbirros', numero: 1, color: '#b0352d', hondo: '#3f0f0c', tinta: '#f2a39b' },
  { clave: 'demonios', nombre: 'Demonios', numero: 1, color: '#7e1414', hondo: '#240505', tinta: '#ef8e8e' },
];

const TITULOS = 'var(--v-font-titulos, var(--font-display))';
const TEXTO = 'var(--v-font-texto, var(--font-ui))';

/** El marco de una ventana, con lo que diga la skin (o el de siempre, aproximado). */
function estiloMarco(v: VentanasSkin | undefined, acento: string): CSSProperties {
  const m = v?.marco ?? {};
  const capas = [m.trama ? `radial-gradient(circle, ${m.trama}22 1.4px, transparent 1.6px)` : '', m.imagen ? `url("${urlDelServidor(m.imagen)}")` : ''].filter(Boolean);
  return {
    backgroundColor: m.fondo ?? 'rgba(20, 22, 34, 0.95)',
    backgroundImage: capas.join(', ') || undefined,
    backgroundSize: m.imagen && m.trama ? '9px 9px, cover' : m.imagen ? 'cover' : '9px 9px',
    border: `${m.grosor ?? 1}px solid ${m.borde ?? `${acento}66`}`,
    borderRadius: m.radio ?? 4,
    boxShadow: [m.filo && `0 0 0 2px ${m.filo}`, m.sombra && `6px 6px 0 ${m.sombra}`].filter(Boolean).join(', ') || undefined,
  };
}

/** Un título de ventana con su tamaño (a escala), color, sombra y giro. */
const Titulo = ({ t, por, escala, children }: { t: TextoVentana | undefined; por: string; escala: number; children: ReactNode }) => (
  <p
    style={{
      fontFamily: TITULOS,
      fontSize: t?.tamano ? t.tamano * escala : undefined,
      color: t?.color ?? por,
      textShadow: t?.sombra ? `2px 2px 0 #000, 3px 3px 0 ${t.sombra}` : undefined,
      transform: t?.giro ? `rotate(${t.giro}deg)` : undefined,
      textTransform: t?.mayusculas === false ? 'none' : 'uppercase',
      lineHeight: 1.05,
      letterSpacing: '0.05em',
    }}
  >
    {children}
  </p>
);

/** La cartela del título del guion (en la cabecera), con lo que diga la skin; sin nada, la de siempre (aproximada). */
const Cartela = ({ v }: { v: VentanasSkin | undefined }) => {
  const c = v?.cartela;
  if (!c || !Object.keys(c).length)
    return (
      <div className="flex justify-center">
        <p className="flex flex-col items-center px-3 py-1" style={{ background: '#ebe2cf', border: '1px solid #b08a3a', borderRadius: 3 }}>
          <span style={{ fontFamily: 'var(--font-guion)', fontSize: 20, color: '#5a1416', lineHeight: 1 }}>Marvel & DC Alpha08d</span>
          <span className="text-[0.5rem] font-semibold uppercase tracking-[0.2em]" style={{ color: '#3a3027' }}>
            por mag1cw
          </span>
        </p>
      </div>
    );
  const borde = c.borde ?? '#111';
  const tamano = (c.titulo?.tamano ?? 24) * 0.8;
  return (
    <div className="flex justify-center py-1">
      <p
        className="flex flex-col items-center gap-0.5 px-3 py-1"
        style={{
          backgroundColor: c.fondo ?? '#ebe2cf',
          backgroundImage: c.trama ? `radial-gradient(circle, ${c.trama}80 1.6px, transparent 1.9px)` : undefined,
          backgroundSize: '9px 9px',
          border: `${c.grosor ?? 3}px solid ${borde}`,
          boxShadow: c.sombra ? `5px 5px 0 ${c.sombra}` : undefined,
          transform: c.giro ? `rotate(${c.giro}deg)` : undefined,
        }}
      >
        <span className="flex items-center gap-2">
          <span
            style={{
              fontFamily: TITULOS,
              fontSize: tamano,
              lineHeight: 1,
              color: c.titulo?.color ?? '#5a1416',
              textTransform: c.titulo?.mayusculas ? 'uppercase' : 'none',
              WebkitTextStroke: `3px ${borde}`,
              paintOrder: 'stroke fill',
              textShadow: c.titulo?.sombra ? `3px 3px 0 ${c.titulo.sombra}` : undefined,
              transform: c.titulo?.giro ? `rotate(${c.titulo.giro}deg)` : undefined,
            }}
          >
            Marvel & DC
          </span>
          <span
            className="px-1.5 py-0.5"
            style={{
              fontFamily: TITULOS,
              fontSize: tamano * 0.55,
              lineHeight: 1,
              background: c.version?.fondo ?? '#5a1416',
              color: c.version?.texto ?? '#fff',
              border: `2px solid ${borde}`,
              boxShadow: c.sombra ? `2px 2px 0 ${c.sombra}` : undefined,
              transform: `rotate(${c.version?.giro ?? -3}deg)`,
            }}
          >
            Alpha08d
          </span>
        </span>
        <span
          className="text-[0.6rem] font-extrabold uppercase"
          style={{ fontFamily: TEXTO, color: c.autor?.color ?? '#3a3027', transform: c.autor?.giro ? `rotate(${c.autor.giro}deg)` : undefined }}
        >
          por mag1cw
        </span>
      </p>
    </div>
  );
};

/**
 * Cómo quedarían las ventanas con la skin que se está editando: la cartela del
 * guion, el reparto de la partida (en arcos o tarjetas) y el panel lateral con la
 * barra y unos mensajes. Es
 * una maqueta (la sala las pinta con botc.css): decorativa, fuera del árbol de
 * accesibilidad.
 */
const VistaPreviaVentanas = ({ definicion: d }: { definicion: DefinicionSkin }) => {
  const v = d.ventanas;
  const p = { ...paletaDeSerie(), ...d.paleta };
  const acento = p.acento ?? '#d4af6a';
  const fuentes = Object.fromEntries(useFuentesVentanas(d)) as CSSProperties;
  const marco = estiloMarco(v, acento);
  const borde = v?.marco?.borde ?? '#050a06';
  const tarjeta = v?.reparto?.forma === 'tarjeta';
  const barra = v?.panel?.barra;
  const burbuja = v?.chat?.burbuja;
  const propia = { ...burbuja, ...v?.chat?.propia };
  const estiloBurbuja = (b: typeof burbuja, propiaDe: boolean): CSSProperties => ({
    background: b?.fondo ?? (propiaDe ? p.contenedor : p.superficieAlta) ?? '#222',
    color: b?.texto ?? p.texto,
    border: `${v?.chat ? 3 : 1}px solid ${b?.borde ?? (v?.chat ? borde : '#34302c')}`,
    borderRadius: b?.radio ?? 8,
    fontFamily: TEXTO,
    fontSize: b?.tamano ? b.tamano * 0.85 : 12,
    boxShadow: v?.marco?.sombra ? `2px 2px 0 ${v.marco.sombra}` : undefined,
  });

  // El piquito de la burbuja (botc.css, sala-piquito-previa), con su fondo y su borde
  const piquito = (b: typeof burbuja, propiaDe: boolean) => {
    const { background, border } = estiloBurbuja(b, propiaDe);
    return { '--pq-fondo': background, '--pq-borde': String(border).split(' solid ')[1] } as CSSProperties;
  };

  return (
    <VentanasSkinContexto.Provider value={ventanasDeSkin(v)}>
      <div aria-hidden="true" className="flex flex-col gap-3" style={{ ...fuentes, color: p.texto }}>
        <Cartela v={v} />
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* El reparto */}
          <div className="flex-1 p-3" style={marco}>
            <div className="text-center">
              <Titulo t={v?.reparto?.titulo} por={p.acentoClaro ?? acento} escala={0.6}>
                Reparto de la partida
              </Titulo>
            </div>
            <p
              className="mx-auto mt-2 w-fit px-2 text-xs font-bold uppercase"
              style={{
                fontFamily: TEXTO,
                background: v?.reparto?.vivos?.fondo,
                color: v?.reparto?.vivos?.texto ?? p.textoTenue,
                border: v?.reparto?.vivos?.fondo ? `2px solid ${borde}` : undefined,
                transform: v?.reparto?.vivos?.giro ? `rotate(${v.reparto.vivos.giro}deg)` : undefined,
              }}
            >
              7/7 jugadores vivos
            </p>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {TIPOS.map((t) => {
                const s = v?.reparto?.tipos?.[t.clave];
                const color = s?.color ?? t.color;
                const hondo = s?.hondo ?? t.hondo;
                return (
                  <div key={t.clave} className="flex flex-col items-center gap-1" style={{ opacity: t.numero === 0 ? 0.55 : 1 }}>
                    <div
                      className="flex aspect-[3/4] w-full flex-col items-center justify-center"
                      style={{
                        background: tarjeta ? `radial-gradient(circle at 50% 40%, ${color}, ${hondo} 78%)` : `radial-gradient(circle at 50% 60%, ${color}, #0a0b12 80%)`,
                        border: tarjeta ? `2px solid ${borde}` : '3px solid #5f584c',
                        borderRadius: tarjeta ? 4 : '999px 999px 2px 2px',
                        boxShadow: tarjeta && v?.marco?.sombra ? `3px 3px 0 ${v.marco.sombra}` : undefined,
                        color: s?.tinta ?? t.tinta,
                      }}
                    >
                      {tarjeta && <IconoVentana clave={t.clave} size={18} />}
                      <span style={{ fontFamily: TITULOS, fontSize: (v?.reparto?.numero?.tamano ?? 35) * 0.55, color: v?.reparto?.numero?.color ?? '#f4f1e4', lineHeight: 1 }}>{t.numero}</span>
                    </div>
                    <span className="text-[0.55rem] font-bold uppercase" style={{ fontFamily: TEXTO, color: s?.tinta ?? t.tinta }}>
                      {t.nombre}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* El panel lateral: la barra y el chat */}
          <div className="flex flex-1 overflow-hidden" style={marco}>
            <div className="flex w-14 shrink-0 flex-col gap-1 p-1" style={{ background: barra?.fondo ?? 'rgba(0,0,0,0.3)', borderRight: `${v?.marco?.grosor ?? 1}px solid ${borde}` }}>
              {[
                { clave: 'mensajes', nombre: 'Mensajes', Respaldo: MessagesSquare, elegida: true },
                { clave: 'conversaciones', nombre: 'Charlas', Respaldo: Users, elegida: false },
              ].map((t) => (
                <span
                  key={t.clave}
                  className="flex flex-col items-center gap-0.5 rounded-[3px] py-1.5 text-[0.5rem] font-semibold uppercase"
                  style={{
                    fontFamily: TEXTO,
                    background: t.elegida ? (barra?.activa ?? `${acento}33`) : undefined,
                    color: t.elegida ? (barra?.textoActiva ?? acento) : (barra?.texto ?? p.textoTenue),
                    border: t.elegida && barra?.activa ? `2px solid ${borde}` : '2px solid transparent',
                  }}
                >
                  <IconoVentana clave={t.clave} Respaldo={t.Respaldo} size={16} strokeWidth={1.5} />
                  {t.nombre}
                </span>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 p-2">
              <Titulo t={v?.chat?.titulo} por={acento} escala={0.6}>
                Mensajes
              </Titulo>
              <span
                className="w-fit rounded-full px-2 text-[0.65rem]"
                style={{
                  fontFamily: TITULOS,
                  background: v?.chat?.canal?.fondo ?? p.contenedor,
                  color: v?.chat?.canal?.texto ?? acento,
                  transform: v?.chat?.canal?.giro ? `rotate(${v.chat.canal.giro}deg)` : undefined,
                }}
              >
                General
              </span>
              <p className="relative ml-3 max-w-[85%] self-start px-2 py-1" style={{ ...estiloBurbuja(burbuja, false), ...(v?.chat && { borderTopLeftRadius: 0 }) }}>
                {v?.chat && <span className="sala-piquito-previa" style={piquito(burbuja, false)} />}
                ¿Quién es el demonio?
              </p>
              <p className="relative mr-3 max-w-[85%] self-end px-2 py-1" style={{ ...estiloBurbuja(propia, true), ...(v?.chat && { borderTopRightRadius: 0 }) }}>
                {v?.chat && <span data-propia className="sala-piquito-previa" style={piquito(propia, true)} />}
                Yo no, seguro
              </p>
              <div className="mt-auto flex items-center gap-1.5">
                <span
                  className="h-7 flex-1 rounded-full"
                  style={{ background: v?.chat?.entrada?.fondo ?? p.superficie, border: `2px solid ${borde}`, boxShadow: v?.chat?.entrada?.borde ? `inset 0 0 0 2px ${v.chat.entrada.borde}` : undefined }}
                />
                <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: v?.chat?.entrada?.enviar ?? p.superficieAlta, color: borde, border: `2px solid ${borde}` }}>
                  <IconoVentana clave="enviar" Respaldo={SendHorizontal} size={14} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </VentanasSkinContexto.Provider>
  );
};

export default VistaPreviaVentanas;
