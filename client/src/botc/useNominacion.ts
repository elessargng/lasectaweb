import { useEffect, useRef, useState } from 'react';
import { ID_CUENTA_ATRAS, ID_REINICIAR, idFichaNominar } from './ids';
import { datosAsiento, describirAsiento } from './nombresAsiento';
import type { AccionesDia, EstadoSala, ResultadoAccion } from './useSala';
import type { TrasVotacion } from './PanelNominacion';

interface Opciones {
  estado: EstadoSala;
  /** Las nominaciones y la calavera (ver AccionesDia). */
  dia: AccionesDia;
  onError: (mensaje: string) => void;
  onAnuncio: (mensaje: string) => void;
}

/** El botón de la ficha de un jugador cuando no se está eligiendo (el de su menú). */
const idMenuFicha = (participanteId: string) => `sala-ficha-${participanteId}-boton`;

/**
 * Nominar (narradores), de la ficha de un asiento a la de otro o a sí misma
 * (haya alguien sentado o no). «Nominar a…» en la ficha que nomina pone todas en
 * modo «elegir»: pulsar una abre la nominación (servidor). Escape, o «Cancelar
 * nominación» en el centro de la plaza, lo cancela. Con la nominación abierta, el narrador
 * tiene en el centro de la plaza Cuenta atrás, Marca (pone o quita la calavera
 * al nominado, solo uno puede llevarla, y cierra la nominación) y Cerrar.
 *
 * El foco acompaña: al empezar a elegir va a la siguiente ficha, al abrir la
 * nominación a «Cuenta atrás», y al cancelar, marcar o cerrar a la ficha de quien nominaba.
 */
export function useNominacion({ estado, dia, onError, onAnuncio }: Opciones) {
  const { plaza, acciones, nominacion } = estado;
  const [eligiendoDesde, setEligiendoDesde] = useState<string | null>(null);
  // Elemento al que llevar el foco cuando se pinte el cambio.
  const focoRef = useRef<string | null>(null);

  // Si el asiento que nominaba ya no existe, no se está eligiendo.
  const desde = eligiendoDesde && plaza.some((a) => a.id === eligiendoDesde) ? eligiendoDesde : null;
  const nombreDe = (jugadorId: string) => {
    const { numero, ocupante } = datosAsiento(estado, jugadorId);
    return describirAsiento(numero, ocupante);
  };

  useEffect(() => {
    const id = focoRef.current;
    const el = id && document.getElementById(id);
    if (!el) return;
    focoRef.current = null;
    el.focus();
  });

  const cancelar = () => {
    if (!desde) return;
    setEligiendoDesde(null);
    focoRef.current = idMenuFicha(desde);
    onAnuncio('Nominación cancelada.');
  };

  // Escape cancela mientras se elige.
  useEffect(() => {
    if (!desde) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setEligiendoDesde(null);
      focoRef.current = idMenuFicha(desde);
      onAnuncio('Nominación cancelada.');
    };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [desde, onAnuncio]);

  const empezar = (id: string) => {
    setEligiendoDesde(id);
    // El foco, a la ficha del asiento siguiente (en el orden de la plaza).
    const i = plaza.findIndex((a) => a.id === id);
    focoRef.current = idFichaNominar(plaza[(i + 1) % plaza.length].id);
    onAnuncio(`Elige a qué ficha nomina el ${nombreDe(id)} (puede ser la suya): pulsa la ficha. Escape para cancelar.`);
  };

  // El Espía nomina a la Virgen: antes de nominar, el narrador dice si registra como aldeano
  const [preguntaEspia, setPreguntaEspia] = useState<{ desde: string; hasta: string } | null>(null);

  const nominar = async (hasta: string) => {
    if (!desde) return;
    setEligiendoDesde(null);
    await mandar(desde, hasta);
  };

  const mandar = async (desde: string, hasta: string, comoAldeano?: boolean) => {
    const r = await dia.nominar(desde, hasta, comoAldeano);
    if (r.ok && r.valor === 'comoAldeano') {
      // Aún no se ha nominado (nadie ve nada): se pregunta y se vuelve a pedir con la respuesta
      setPreguntaEspia({ desde, hasta });
    } else if (r.ok && r.valor) {
      // La Virgen: quien nomina se ejecuta al momento (con dos vivos, «final»: el foco va al diálogo de qué hacer)
      if (r.valor === 'ejecutado') focoRef.current = idMenuFicha(desde);
      onAnuncio(`La Virgen: ejecutado al momento el ${nombreDe(desde)}.`);
    } else if (r.ok) {
      focoRef.current = ID_CUENTA_ATRAS;
    } else {
      focoRef.current = idMenuFicha(desde);
      onError(r.error);
    }
  };

  const actuar = async (hacer: () => Promise<ResultadoAccion>) => {
    const r = await hacer();
    if (!r.ok) onError(r.error);
    return r.ok;
  };

  const nominado = nominacion ? plaza.find((a) => a.id === nominacion.hasta) : undefined;

  // Las nominaciones de hoy (del registro, que solo tienen los narradores): quién ya
  // nominó y quién ya fue nominado. Es solo un aviso: el narrador puede repetir.
  // Las expulsiones de viajeros no son nominaciones: no cuentan.
  const { fase, votaciones } = estado;
  const deHoy = fase.momento === 'dia' ? votaciones.filter((v) => v.dia === fase.numero && !v.expulsion) : [];
  const nominaronHoy = new Set(deHoy.map((v) => v.nominaAsiento));
  const nominadosHoy = new Set(deHoy.map((v) => v.nominadoAsiento));

  return {
    /** Para «Nominar a…» en la ficha de cada asiento (si el servidor deja nominar). */
    onNominar: acciones.includes('dia:nominar') ? (id: string) => () => empezar(id) : undefined,
    /** Si el asiento ya ha nominado hoy. */
    yaNomino: (id: string) => nominaronHoy.has(id),
    /**
     * Si se está eligiendo, cómo es la ficha de ese asiento: la que nomina o
     * candidata. Todas se pueden elegir, también la que nomina (se nomina a sí misma)
     * y las que ya fueron nominadas hoy (se avisa, pero se deja).
     */
    eligiendo: (id: string) =>
      desde
        ? {
            papel: (id === desde ? 'origen' : 'candidata') as 'origen' | 'candidata',
            onPulsar: () => nominar(id),
            yaNominado: nominadosHoy.has(id),
          }
        : undefined,
    /** Se está eligiendo a quién nomina: el centro de la plaza ofrece cancelar. */
    cancelar: desde ? cancelar : null,
    /** El Espía nomina a la Virgen: si registra como aldeano (ver DialogoRegistroEspia), o null. */
    preguntaEspia: preguntaEspia
      ? {
          nomina: nombreDe(preguntaEspia.desde),
          nominado: nombreDe(preguntaEspia.hasta),
          onResponder: (comoAldeano: boolean) => {
            setPreguntaEspia(null);
            void mandar(preguntaEspia.desde, preguntaEspia.hasta, comoAldeano);
          },
          onCancelar: () => {
            setPreguntaEspia(null);
            focoRef.current = idMenuFicha(preguntaEspia.desde);
            onAnuncio('Nominación cancelada.');
          },
        }
      : null,
    /** El panel del centro (solo si el servidor deja manejar la nominación). */
    panel:
      nominacion && acciones.includes('dia:cerrarNominacion')
        ? {
            marcado: !!nominado && estado.calavera?.jugadorId === nominado.id,
            // Expulsión de un viajero: sin calavera (si sale, muere al terminar la votación)
            expulsion: nominacion.expulsion,
            secreta: !!nominacion.privada,
            puedeCuentaAtras: acciones.includes('dia:cuentaAtras'),
            votos: acciones.includes('dia:votosNecesarios')
              ? {
                  necesarios: nominacion.votosNecesarios,
                  porDefecto: nominacion.votosNecesariosPorDefecto,
                  maximo: Math.max(1, plaza.length),
                  onCambiar: (votos: number | null) => void actuar(() => dia.votosNecesarios(votos)),
                }
              : null,
            marcaActual: (() => {
              const { calavera } = estado;
              if (!calavera || nominacion.expulsion) return null;
              const { numero, ocupante } = datosAsiento(estado, calavera.jugadorId);
              const { votos } = calavera;
              return `${describirAsiento(numero, ocupante)}${votos === null ? '' : `, ${votos === 1 ? '1 voto' : `${votos} votos`}`}`;
            })(),
            // Acabada la votación, lo que toca: si empata con quien lleva la calavera, desmarcar
            // (va antes: con una marca, los votos por defecto ya piden uno más); si llega a
            // los votos y la supera, marcar; si no, cerrar. En una expulsión, solo cerrar.
            toca: ((): TrasVotacion | null => {
              const votacion = nominacion.votacion;
              if (!votacion?.terminada) return null;
              if (nominacion.expulsion) return 'cerrar';
              const marca = estado.calavera && estado.calavera.jugadorId !== nominacion.hasta ? estado.calavera.votos : null;
              if (marca !== null && votacion.votos === marca) return 'desmarcar';
              if (votacion.votos >= nominacion.votosNecesarios && (marca === null || votacion.votos > marca)) return 'marca';
              return 'cerrar';
            })(),
            // Desmarcar, como marcar, cierra la nominación: el foco vuelve a la ficha de quien nominaba.
            onDesmarcar: acciones.includes('dia:desmarcar') && !nominacion.expulsion
              ? async () => {
                  if (await actuar(dia.desmarcar)) focoRef.current = idMenuFicha(nominacion.desde);
                }
              : null,
            // El botón desaparece al arrancarla: el foco pasa a «Reiniciar».
            onCuentaAtras: async () => {
              if (await actuar(dia.cuentaAtras)) focoRef.current = ID_REINICIAR;
            },
            // Con la cuenta atrás o la votación en marcha: la deja como recién abierta.
            onReiniciar: acciones.includes('dia:reiniciarVotacion')
              ? async () => {
                  if (await actuar(dia.reiniciarVotacion)) {
                    focoRef.current = ID_CUENTA_ATRAS;
                    onAnuncio('Votación reiniciada.');
                  }
                }
              : null,
            // Marcar (o desmarcar) cierra la nominación: el foco vuelve a la ficha de quien nominaba.
            onMarca: async () => {
              const ok = await actuar(() => dia.marcar(nominacion.hasta, estado.calavera?.jugadorId !== nominacion.hasta));
              if (ok) focoRef.current = idMenuFicha(nominacion.desde);
            },
            onCerrar: async () => {
              if (await actuar(dia.cerrarNominacion)) focoRef.current = idMenuFicha(nominacion.desde);
            },
          }
        : null,
  };
}
