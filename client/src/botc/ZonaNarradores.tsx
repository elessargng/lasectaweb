import { useState, type CSSProperties } from 'react';
import { conQuienConversa } from './conversacionDe';
import AccesoGrimorio from './AccesoGrimorio';
import PeticionesAlNarrador from './PeticionesAlNarrador';
import type { ContactoParticipante } from './BotonesContacto';
import type { PistasParticipante } from './useVideollamada';
import CuadroAvatar from './CuadroAvatar';
import CuadroNarrador from './CuadroNarrador';
import { useFichas } from './fichas';
import { botonPrincipal, botonSecundario } from './estilos';
import { ID_SIN_NARRADOR } from './ids';
import type { AccionesParticipantes, EstadoSala, Participante, ResultadoAccion } from './useSala';
import type { Seguimiento } from './seguimiento';

interface ZonaNarradoresProps {
  estado: EstadoSala;
  /** Hacerse narrador o pedir serlo, pedir ver el grimorio y responder a quien lo pide (ver AccionesParticipantes). */
  participantes: Pick<AccionesParticipantes, 'hacerseNarrador' | 'solicitarGrimorio' | 'accesoGrimorio' | 'solicitarNarrador' | 'responderNarrador'>;
  /** Para avisar de errores de las acciones. */
  onError: (mensaje: string) => void;
  /** Escribir y conversar con un narrador (lo que se pueda). */
  contacto?: (participante: Participante) => ContactoParticipante | undefined;
  /** Lo que se ve y se oye de cada uno en la plaza. */
  pistas?: Map<string, PistasParticipante>;
  /** Seguir a otro narrador a sus conversaciones privadas (visitantes y narradores); null si no se puede. */
  seguimiento?: Seguimiento | null;
  /** Abre el diálogo para añadir un narrador virtual (ver DialogoNarradorVirtual). */
  onAnadirVirtual: () => void;
}

/**
 * Arriba a la izquierda: un cuadro por narrador, uno al lado del otro (si no caben
 * a su tamaño, se encogen lo justo para repartirse el ancho de la columna). Sin
 * narrador, un cuadro vacío con «Hacerse narrador» dentro si el servidor lo
 * permite (`estado.acciones`), y «Narrador virtual» para añadir uno que lleve la
 * partida solo; los dos están también en el menú de usuario. Las opciones
 * del narrador van en la cabecera (MenuNarrador).
 *
 * Con narrador, quien no lo es puede pedir serlo también («Pedir ser narrador»):
 * pedido, el botón se queda como «Narrador solicitado» (desactivado) hasta que
 * un narrador responde.
 *
 * Debajo, para los narradores, quién pide ver el grimorio y quién pide narrar.
 */
const ZonaNarradores = ({ estado, participantes, onError, contacto, pistas, seguimiento, onAnadirVirtual }: ZonaNarradoresProps) => {
  // El Deus Ex Fiasco en juego (NPC): su ficha va debajo del retrato del narrador
  const { todosPorId } = useFichas();
  const deusExFiasco = estado.npcs.includes('deusexfiasco') ? todosPorId.get('deusexfiasco') : undefined;
  const [pidiendo, setPidiendo] = useState(false);

  const narradores = estado.participantes.filter((p) => p.rol === 'narrador');
  const yo = estado.participantes.find((p) => p.id === estado.yo);
  const puede = (accion: string) => estado.acciones.includes(accion);

  const actuar = async (hacer: () => Promise<ResultadoAccion>) => {
    const r = await hacer();
    if (!r.ok) onError(r.error);
    return r.ok;
  };

  // Sin `disabled` mientras responde: desactivar el botón con el foco dentro lo tira al body.
  const hacerseNarrador = async () => {
    if (pidiendo) return;
    setPidiendo(true);
    await actuar(participantes.hacerseNarrador);
    setPidiendo(false);
  };

  return (
    <div className="flex shrink-0 flex-col gap-3">
      {narradores.length > 0 ? (
        // Siempre en fila: si saltaran de línea, el nombre de los de arriba (que cuelga bajo el
        // cuadro) quedaría debajo de los de abajo. Cada cuadro mide lo de siempre o, si no caben,
        // su parte del ancho de la lista (100cqw: la lista es su contenedor), menos los huecos (gap-4)
        <ul
          className="flex gap-4 [container-type:inline-size]"
          style={{ '--sala-avatar-zona': 'var(--sala-avatar, 10rem)' } as CSSProperties}
        >
          {narradores.map((n) => (
            <li
              key={n.id}
              className="min-w-0"
              style={
                narradores.length > 1
                  ? ({
                      '--sala-avatar': `min(var(--sala-avatar-zona), calc((100cqw - ${narradores.length - 1}rem) / ${narradores.length}))`,
                    } as CSSProperties)
                  : undefined
              }
            >
              <CuadroNarrador
                narrador={n}
                esYo={n.id === estado.yo}
                npc={deusExFiasco}
                // El virtual no conversa ni enseña su grimorio: dice lo que va pasando
                frase={n.persona.tipo === 'virtual' ? estado.narradorVirtual?.frase ?? null : undefined}
                contacto={n.persona.tipo === 'virtual' ? undefined : contacto?.(n)}
                // A uno mismo no se le sigue, ni al virtual (no conversa)
                seguir={
                  seguimiento && n.id !== estado.yo && n.persona.tipo !== 'virtual'
                    ? { siguiendo: seguimiento.siguiendo === n.id, onAlternar: () => seguimiento.onAlternar(n) }
                    : undefined
                }
                video={pistas?.get(n.id)?.video}
                espejo={n.id === estado.yo}
                hablando={pistas?.get(n.id)?.hablando}
                enConversacion={conQuienConversa(estado, n.id)}
                escuchando={estado.conversaciones.some((c) => c.oyentes.includes(n.id))}
                // Micro cerrado en la plaza (quien conversa o escucha ya lleva su icono)
                silenciado={
                  !!pistas?.get(n.id) &&
                  !pistas.get(n.id)!.microfono &&
                  !estado.conversaciones.some((c) => c.miembros.includes(n.id) || c.oyentes.includes(n.id))
                }
                grimorio={
                  puede('sala:solicitarGrimorio')
                    ? { onSolicitar: () => void actuar(participantes.solicitarGrimorio) }
                    : yo?.rol === 'visitante' && yo.accesoGrimorio === 'solicitado'
                      ? 'solicitado'
                      : undefined
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <CuadroAvatar
          titulo="Narrador"
          vacio
          contenido={
            <div className="flex flex-col items-center gap-2 text-center">
              {/* No se ve (el cuadro vacío ya lo dice), pero el lector lo lee y recibe el foco al quedarse la sala sin narrador */}
              <p id={ID_SIN_NARRADOR} tabIndex={-1} className="sr-only">
                La sala no tiene narrador.
              </p>
              {puede('sala:hacerseNarrador') && (
                <button
                  type="button"
                  onClick={hacerseNarrador}
                  aria-disabled={pidiendo}
                  className={`${botonPrincipal} px-2 py-1 text-xs`}
                >
                  Hacerse narrador
                </button>
              )}
              {puede('narradorVirtual:anadir') && (
                <button type="button" onClick={onAnadirVirtual} aria-haspopup="dialog" className={`${botonSecundario} px-2 py-1 text-xs`}>
                  Narrador virtual
                </button>
              )}
            </div>
          }
        />
      )}
      {narradores.length > 0 && (puede('sala:solicitarNarrador') || yo?.pideNarrar) && (
        // Pedido, no se quita ni se desactiva con `disabled`: el foco se queda en él
        <button
          type="button"
          onClick={yo?.pideNarrar ? undefined : () => void actuar(participantes.solicitarNarrador)}
          aria-disabled={!!yo?.pideNarrar}
          className={`${botonSecundario} self-start px-2 py-1 text-xs aria-disabled:cursor-default aria-disabled:opacity-60`}
        >
          {yo?.pideNarrar ? 'Narrador solicitado' : 'Pedir ser narrador'}
        </button>
      )}
      {yo && <AccesoGrimorio estado={estado} yo={yo} responderAcceso={participantes.accesoGrimorio} onError={onError} />}
      {yo?.rol === 'narrador' && (
        <PeticionesAlNarrador
          id="sala-solicitudes-narrador"
          titulo="Narradores"
          piden={estado.participantes.filter((p) => p.pideNarrar && p.rol !== 'narrador')}
          frase="pide ser narrador."
          yo={yo}
          responder={participantes.responderNarrador}
          onError={onError}
        />
      )}
    </div>
  );
};

export default ZonaNarradores;
