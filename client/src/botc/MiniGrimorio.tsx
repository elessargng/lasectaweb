import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import FichaRedonda from './FichaRedonda';
import PersonajeEnFicha from './PersonajeEnFicha';
import RecordatoriosFicha from './RecordatoriosFicha';
import { ESCALA_RECORDATORIO } from './FichaRecordatorio';
import { describirRecordatorio, useFichas } from './fichas';
import type { EstadoSala, FichaEnviada, Recordatorio } from './useSala';

/** El nombre corto de cada asiento: quien se sienta, o «Asiento 3» si está libre. */
export const nombresDeAsientos = (estado: EstadoSala): Record<string, string> =>
  Object.fromEntries(
    estado.plaza.map((a, i) => [a.id, estado.participantes.find((p) => p.id === a.participanteId)?.nombre ?? `Asiento ${i + 1}`]),
  );

interface MiniGrimorioProps {
  fichas: FichaEnviada[];
  /** Los faroles del demonio (ids de personaje): van en el centro. */
  faroles?: string[];
  /** El nombre corto de cada asiento («Ana», o «Asiento 3» si está libre). */
  nombres: Record<string, string>;
  /** Para editar: la ficha elegida y cómo elegir otra (las fichas son botones). Sin esto, solo se ven. */
  elegida?: string | null;
  onElegir?: (jugadorId: string) => void;
  /** Quitar un recordatorio pulsándolo (al editar). */
  onQuitarRecordatorio?: (jugadorId: string, r: Recordatorio) => void;
}

/**
 * Un grimorio en pequeño (el que el narrador envía al Espía o a la Viuda): las
 * fichas en círculo, como en la plaza (la 1 a las 12), cada una con su personaje,
 * su sudario si está muerto, el nombre de quien se sienta y sus recordatorios
 * hacia el centro. Las fichas encogen cuantas más hay. Usa las mismas piezas que
 * la plaza (FichaRedonda, PersonajeEnFicha, RecordatoriosFicha), con su propio
 * --sala-ficha.
 *
 * En el centro, los faroles del demonio, si los hay (como en el grimorio de verdad).
 */
const MiniGrimorio = ({ fichas, faroles = [], nombres, elegida, onElegir, onQuitarRecordatorio }: MiniGrimorioProps) => {
  const { todosPorId } = useFichas();
  const ref = useRef<HTMLDivElement>(null);
  const [lado, setLado] = useState(480);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setLado(el.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const total = fichas.length;
  // Cuantas más fichas, más pequeñas (sin pasar de un sexto del lado)
  const ficha = Math.round(lado * Math.min(0.17, 1.75 / Math.max(total, 1)));
  const recordatorio = ficha * ESCALA_RECORDATORIO;

  return (
    <div
      ref={ref}
      className="relative mx-auto aspect-square w-full max-w-[34rem]"
      style={{ '--sala-ficha': `${ficha}px` } as CSSProperties}
    >
      {/* El tapete: un círculo de tinta morada con filo de latón */}
      <div aria-hidden="true" className="absolute inset-[4%] rounded-full border border-gold/25 bg-[radial-gradient(circle,rgba(75,60,134,0.35),rgba(11,9,20,0.6))]" />
      {total === 0 && <p className="absolute inset-0 flex items-center justify-center text-sm text-on-surface-muted">La plaza no tiene asientos.</p>}
      <ol className="contents">
        {fichas.map((f, i) => {
          const angulo = (2 * Math.PI * i) / total;
          const x = Math.sin(angulo);
          const y = -Math.cos(angulo);
          // El centro de la ficha, dejando sitio para el nombre por fuera
          const radio = lado / 2 - ficha * 0.72;
          const personaje = f.personaje ? todosPorId.get(f.personaje) : undefined;
          const nombre = nombres[f.jugadorId] ?? `Asiento ${i + 1}`;
          const descripcion = [
            `${i + 1}, ${nombre}`,
            personaje ? personaje.nombre.texto : 'sin personaje',
            f.alineamiento ? (f.alineamiento === 'bueno' ? 'bueno' : 'malvado') : '',
            f.muerto ? 'muerto' : '',
            f.recordatorios.length ? `recordatorios: ${f.recordatorios.map((r) => describirRecordatorio(r, todosPorId.get(r.personaje))).join(', ')}` : '',
          ]
            .filter(Boolean)
            .join(', ');
          const contenido = (
            <FichaRedonda viajero={personaje?.tipo === 'traveller'} muerto={f.muerto}>{personaje && <PersonajeEnFicha personaje={personaje} alineamiento={f.alineamiento} />}</FichaRedonda>
          );
          // Los recordatorios, por dentro de la ficha, apilados hacia el centro
          const radioRec = radio - ficha / 2 - recordatorio / 2 - 2;
          return (
            <li key={f.jugadorId} className="contents">
              <div
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: lado / 2 + x * radio, top: lado / 2 + y * radio }}
              >
                {onElegir ? (
                  <button
                    type="button"
                    aria-pressed={elegida === f.jugadorId}
                    aria-label={descripcion}
                    onClick={() => onElegir(f.jugadorId)}
                    className={`block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-main ${
                      elegida === f.jugadorId ? 'ring-2 ring-gold-bright ring-offset-2 ring-offset-background' : 'hover:brightness-110'
                    }`}
                  >
                    {contenido}
                  </button>
                ) : (
                  <span role="img" aria-label={descripcion} className="block">
                    {contenido}
                  </span>
                )}
                <span aria-hidden="true" className="mt-0.5 max-w-[calc(var(--sala-ficha)*1.4)] truncate text-center text-[0.7rem] leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                  {nombre}
                </span>
              </div>
              <RecordatoriosFicha
                recordatorios={f.recordatorios}
                style={{ left: lado / 2 + x * radioRec, top: lado / 2 + y * radioRec }}
                hacia={{ x: -x, y: -y }}
                puedeQuitar={() => !!onQuitarRecordatorio}
                onQuitar={(r) => onQuitarRecordatorio?.(f.jugadorId, r)}
                // Al editar se quitan también desde el panel de la ficha elegida; aquí, para el lector, se repetirían
                soloRaton
              />
            </li>
          );
        })}
      </ol>
      {faroles.length > 0 && (
        // Los faroles, en el centro: el lector los oye en una frase, después de las fichas
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
          <p className="sr-only">
            Faroles:{' '}
            {faroles.map((id, i) => {
              const p = todosPorId.get(id);
              return (
                <span key={`${id}-${i}`} lang={p?.nombre.lang}>
                  {i > 0 ? ', ' : ''}
                  {p?.nombre.texto ?? id}
                </span>
              );
            })}
            .
          </p>
          <span aria-hidden="true" className="font-ui text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-on-surface-muted">
            Faroles
          </span>
          <div aria-hidden="true" className="flex gap-1" style={{ '--sala-ficha': `${Math.round(ficha * 0.8)}px` } as CSSProperties}>
            {faroles.map((id, i) => {
              const p = todosPorId.get(id);
              return <FichaRedonda key={`${id}-${i}`}>{p && <PersonajeEnFicha personaje={p} alineamiento={null} />}</FichaRedonda>;
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MiniGrimorio;
