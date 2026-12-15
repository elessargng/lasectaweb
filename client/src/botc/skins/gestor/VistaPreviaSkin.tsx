import type { CSSProperties } from 'react';
import { urlDelServidor } from '../../../utils/api';
import Mano from '../../Mano';
import { imagenSilla, type EstiloMano } from '../../marcas';
import VelaVoto from '../../VelaVoto';
import { ManosPropiasSkinContexto, VelaSkinContexto } from '../variables';
import { useMenosMovimiento } from '../../useMenosMovimiento';
import CapaEfectos from '../CapaEfectos';
import { paletaDeSerie, rgbDe } from '../paleta';
import type { DefinicionSkin } from '../tipos';
import { fondoDeSerie, urlDeSerie, useDeSerie } from '../deSerie';
import { useFuentesSkin } from '../useAplicarSkin';

const url = (ruta: string) => `url("${urlDelServidor(ruta)}")`;

/** Una ficha redonda: su cara (la de la skin o la de siempre) y, encima, el marco. */
const Ficha = ({ cara, deSerie, marco }: { cara?: string; deSerie: string; marco?: string }) => (
  <span
    className="relative block h-16 w-16 rounded-full shadow-lg"
    style={{ background: cara ? `${url(cara)} center / cover no-repeat` : deSerie ? `url('${deSerie}') center / 110% no-repeat` : undefined }}
  >
    {marco && <span className="absolute -inset-[8%]" style={{ background: `${url(marco)} center / contain no-repeat` }} />}
  </span>
);

/**
 * Cómo quedaría la sala con la skin que se está editando: el fondo con su velo, el
 * resplandor y los efectos (si no se pide menos movimiento), una silla vacía, las
 * fichas, una cámara (hablando) y un panel con la paleta y las fuentes. Decorativa:
 * fuera del árbol de accesibilidad (lo que cambia ya lo dice el formulario).
 */
const VistaPreviaSkin = ({ definicion: d, nombre, noche }: { definicion: DefinicionSkin; nombre: string; noche: boolean }) => {
  const menosMovimiento = useMenosMovimiento();
  // Lo que no cambia, de la skin de serie (al llegar, se pinta)
  const serie = useDeSerie();
  const p = { ...paletaDeSerie(), ...d.paleta };
  const fuentes = Object.fromEntries(useFuentesSkin(d)) as CSSProperties;
  const fondo = d.fondo;
  const imagenFondo = fondo ? (fondo.tipo === 'imagen' ? fondo.url : fondo.poster) : undefined;
  const velo = fondo?.velo ?? serie.fondo?.velo ?? 0;
  const silla = d.plaza?.sillas?.arriba ? urlDelServidor(d.plaza.sillas.arriba) : imagenSilla(d.plaza?.silla === 'clasica' || d.plaza?.silla === 'tronos' ? d.plaza.silla : 'comedor', 'arriba');
  const aro = d.camara?.aro ?? p.grimorioClaro;
  const camara = d.camara;
  const bordeCamara: CSSProperties = camara?.marco
    ? {
        borderStyle: 'solid',
        borderWidth: camara.grosor ?? 8,
        borderImage: `${url(camara.marco)} ${camara.corte ?? 30} / ${camara.grosor ?? 8}px / 0 stretch`,
      }
    : { border: `1px solid ${camara?.borde ?? `rgba(${rgbDe(p.acento)}, 0.7)`}` };

  return (
    <div
      aria-hidden="true"
      className="relative h-[420px] overflow-hidden rounded border border-outline-ghost"
      style={{ ...fuentes, background: p.fondo, color: p.texto }}
    >
      {/* El fondo y su velo */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(rgba(${rgbDe(p.fondo)}, ${velo}), rgba(${rgbDe(p.fondo)}, ${velo})), ${imagenFondo ? url(imagenFondo) : `url("${fondoDeSerie()}")`} center / cover no-repeat`,
        }}
      />
      {fondo?.tipo === 'video' && !menosMovimiento && (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: 1 - velo }}
          src={urlDelServidor(fondo.url)}
          poster={fondo.poster ? urlDelServidor(fondo.poster) : undefined}
          muted
          loop
          autoPlay
          playsInline
        />
      )}
      {d.resplandor && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 50% 55%, rgba(${rgbDe(d.resplandor.color)}, ${d.resplandor.intensidad * 0.55}) 0%, rgba(${rgbDe(d.resplandor.color)}, ${d.resplandor.intensidad * 0.25}) 45%, rgba(${rgbDe(d.resplandor.color)}, ${d.resplandor.intensidad * 0.08}) 80%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {!menosMovimiento && d.efectos && d.efectos.length > 0 && <CapaEfectos efectos={d.efectos} noche={noche} contenida />}

      {/* La plaza: una silla vacía, las fichas y una cámara hablando, con el halo */}
      <div
        className="absolute left-1/2 top-[30%] h-44 w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
        style={{ background: `radial-gradient(ellipse, rgba(${rgbDe(d.plaza?.halo ?? p.acento)}, 0.22), transparent 70%)` }}
      />
      <div className="absolute inset-x-0 top-6 flex flex-wrap items-end justify-center gap-4 px-4">
        <img src={silla || undefined} alt="" className="h-24 w-auto object-contain drop-shadow-lg" />
        <Ficha cara={d.ficha?.reverso} deSerie={urlDeSerie(serie.ficha?.reverso)} marco={d.ficha?.marco} />
        <Ficha cara={d.ficha?.reversoMuerta} deSerie={urlDeSerie(serie.ficha?.reversoMuerta)} marco={d.ficha?.marco} />
        <span className="relative block h-16 w-16">
          <Ficha cara={d.ficha?.anverso} deSerie={urlDeSerie(serie.ficha?.anverso)} marco={d.ficha?.marco} />
          <ManosPropiasSkinContexto.Provider value={d.manos ?? null}>
            <Mano forma="palma" conSkin estilo={(d.mano as EstiloMano | undefined) ?? 'defecto'} className="absolute -right-[8%] -top-[12%] w-[55%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" />
          </ManosPropiasSkinContexto.Provider>
        </span>
        <VelaSkinContexto.Provider value={d.vela ?? {}}>
          <VelaVoto encendida className="h-14 w-12" />
        </VelaSkinContexto.Provider>
        <span
          className="block h-24 w-20 rounded-sm"
          style={{
            ...bordeCamara,
            background: `linear-gradient(160deg, ${p.superficieAlta}, ${p.grimorioHondo})`,
            boxShadow: `0 0 0 2px ${aro}, 0 0 14px 3px rgba(${rgbDe(aro)}, 0.6)`,
          }}
        />
      </div>

      {/* Un panel con la paleta y las fuentes */}
      <div
        className="absolute inset-x-6 bottom-6 rounded border p-4 shadow-xl"
        style={{ background: `rgba(${rgbDe(p.superficie)}, 0.92)`, borderColor: p.borde }}
      >
        <p className="font-display text-2xl leading-tight" style={{ color: p.acentoClaro }}>
          {nombre || 'Skin sin nombre'}
        </p>
        <p className="mt-1 text-sm">Al caer la noche, el narrador despierta a los que tienen algo que hacer.</p>
        <p className="text-sm" style={{ color: p.textoTenue }}>
          Texto tenue: notas y ayudas.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 font-ui text-xs uppercase tracking-wider">
          <span className="rounded border px-3 py-1.5" style={{ background: p.contenedor, borderColor: p.acento, color: p.acentoClaro }}>
            Votar
          </span>
          <span className="rounded px-3 py-1.5" style={{ background: p.grimorio, color: p.texto }}>
            Grimorio
          </span>
          <span className="rounded px-3 py-1.5" style={{ background: p.peligroHondo, color: p.peligroPalido, border: `1px solid ${p.peligro}` }}>
            Ejecutado
          </span>
          <span className="rounded px-3 py-1.5" style={{ border: `1px solid ${p.bueno}`, color: p.buenoClaro }}>
            Bueno
          </span>
        </div>
      </div>
    </div>
  );
};

export default VistaPreviaSkin;
