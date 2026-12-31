import type { EnvioDespertar } from '../../partida/despertar';
import type { CausaMuerte } from '../../partida/diario';
import type { SalaDeJuego } from '../../SalaDeJuego';
import type { MuerteRevelada } from '../frases';
import { numeroDe } from '../noche/informacionFalsa';
import { identidadDe } from '../../partida/Grimorio';
import { causasApuntadas, muertes, nochesPorAsiento, personajesPorAsiento, ultimaNoche } from '../../partida/proyecciones/historiaAsientos';

/** Lo que hizo alguien una noche: a quiénes eligió, lo que le dio el narrador (y si era falso) y si estaba droison. */
interface NocheApuntada {
  noche: number;
  /** Cada elección, sus asientos (la Pitonisa elige dos de una vez). */
  eligio: string[][];
  infos: { envio: EnvioDespertar; falsa: boolean }[];
  droison: 'envenenado' | 'borracho' | null;
}

/**
 * Lo que ha pasado en la partida, para contarlo al revelar el grimorio y contestar
 * al Artista: lo que elige y la información que recibe cada uno cada noche (y si
 * era falsa o estaba envenenado) y cómo y cuándo muere. Sale del diario de la
 * partida (ver cronicaDe): no se apunta aparte.
 */
export interface Cronica {
  /** Por asiento, sus noches (solo las que eligió o recibió algo). */
  noches: Map<string, NocheApuntada[]>;
  muertes: Map<string, MuerteRevelada>;
  /** Por asiento, el personaje que tenía antes de pasar a ser el Imp (la Mujer Escarlata, el esbirro del Imp que se mata). */
  antes: Map<string, string>;
  /** La última noche que se ha jugado. */
  ultimaNoche: number;
  /** Lo que ha acabado la partida o conviene dejar dicho (CAUSAS_FIN_PARTIDA): de ahí salen los logros. */
  causas: Set<string>;
}

/** Si un mensaje del narrador es información (un número, un sí o un no, un alineamiento, «Este jugador es»). */
const esInformacion = (m: EnvioDespertar): boolean =>
  numeroDe(m) !== null || ['si', 'no', 'bueno', 'malvado'].includes(m.ficha ?? '') || m.tarjeta === 'esteJugadorEs';

type Diario = Parameters<typeof nochesPorAsiento>[0];

const esDemonioDelGuion = ({ partida }: SalaDeJuego, personaje: string) => partida.guion.personaje(personaje)?.tipo === 'demon';

function esMalvado({ partida }: SalaDeJuego, asiento: string): boolean {
  const a = partida.plaza().find((x) => x.id === asiento);
  return !!a && partida.grimorio.fichas.alineamiento(a) === 'malvado';
}

/** Las noches de cada asiento con algo que contar. De los malvados no se cuenta la información (la suya no es de su habilidad). */
function nochesApuntadas(juego: SalaDeJuego, diario: Diario): Map<string, NocheApuntada[]> {
  const noches = new Map<string, NocheApuntada[]>();
  for (const [asiento, lista] of nochesPorAsiento(diario)) {
    const infos = (n: (typeof lista)[number]) => (esMalvado(juego, asiento) ? [] : n.infos.filter((i) => esInformacion(i.envio)));
    const apuntadas = lista.map((n) => ({ ...n, infos: infos(n) })).filter((n) => n.eligio.length || n.infos.length);
    if (apuntadas.length) noches.set(asiento, apuntadas);
  }
  return noches;
}

/** Lo que causó una muerte: la ejecución, el Exterminador, el demonio (o el demonio que se mata a sí mismo) u otra cosa. */
function causaDe(juego: SalaDeJuego, asiento: string, c: CausaMuerte): MuerteRevelada['causa'] {
  if (c === 'ejecucion') return 'ejecucion';
  if (c === 'slayer') return 'exterminador';
  if (!esDemonioDelGuion(juego, c)) return 'otra';
  const muerto = juego.partida.plaza().find((a) => a.id === asiento);
  return muerto && identidadDe(muerto) === c ? 'suicidio' : 'demonio';
}

function muertesReveladas(juego: SalaDeJuego, diario: Diario): Map<string, MuerteRevelada> {
  return new Map([...muertes(diario)].map(([asiento, m]) => [asiento, { momento: m.momento, numero: m.numero, causa: causaDe(juego, asiento, m.causa) }]));
}

/** Lo que tenía antes quien pasa a ser el demonio (la Mujer Escarlata, el esbirro del Imp que se mata). */
function antesDeSerDemonio(juego: SalaDeJuego, diario: Diario): Map<string, string> {
  const antes = new Map<string, string>();
  for (const [asiento, personajes] of personajesPorAsiento(diario)) {
    const [anterior, ultimo] = personajes.slice(-2);
    if (personajes.length >= 2 && esDemonioDelGuion(juego, ultimo)) antes.set(asiento, anterior);
  }
  return antes;
}

/** La crónica de la partida, sacada de su diario (ver proyecciones/historiaAsientos). */
export function cronicaDe(juego: SalaDeJuego): Cronica {
  const diario = juego.partida.registro.hechos();
  return {
    noches: nochesApuntadas(juego, diario),
    muertes: muertesReveladas(juego, diario),
    antes: antesDeSerDemonio(juego, diario),
    ultimaNoche: ultimaNoche(diario),
    causas: new Set(causasApuntadas(diario)),
  };
}

/** El narrador virtual apunta en el diario una causa del final (de ahí salen los logros, ver cronicaDe). */
export function apuntarCausa(juego: SalaDeJuego, id: string): void {
  juego.narrador.paso('narradorVirtual:causa', () => juego.partida.cronista.anotar({ tipo: 'causa', id }));
}
