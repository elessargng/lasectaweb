import type { PreguntaPartida, QuienPregunta } from '../partida/preguntaPartida';
import type { SalaDeJuego } from '../SalaDeJuego';
import { identidadDe } from '../partida/Grimorio';
import type { Jugador } from '../partida/Jugador';
import { esDemonio } from './final/comprobarFinal';
import type { Cronica } from './final/cronica';
import { tipoReal } from './plazaDeJuego';

/** Si un asiento es lo que se pregunta: el demonio lo es también la Mujer Escarlata que lo ha heredado. */
function es(juego: SalaDeJuego, jugador: Jugador, quien: QuienPregunta): boolean {
  const { partida } = juego;
  if (quien.por === 'personaje') return identidadDe(jugador) === quien.personaje;
  if (quien.por === 'tipo') return quien.tipo === 'demon' ? esDemonio(juego, jugador) : tipoReal(juego, jugador) === quien.tipo;
  return (partida.grimorio.fichas.alineamiento(jugador) ?? 'bueno') === quien.alineamiento;
}

/** Sin tildes ni mayúsculas: para comparar la inicial. */
const llana = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

type De<T extends PreguntaPartida['tipo']> = Extract<PreguntaPartida, { tipo: T }>;

/** Con lo que se contesta: la plaza, lo apuntado en la crónica y los asientos que son lo que se pregunta. */
interface Mirada {
  juego: SalaDeJuego;
  cronica: Cronica;
  plaza: readonly Jugador[];
  conQuien: Jugador[];
}

/** Solo los que se sientan tienen nombre. */
const nombreDe = ({ sala }: SalaDeJuego, a: Jugador) => (a.participanteId ? sala.participantes.buscar(a.participanteId)?.nombre : undefined);

const empiezaPor = (nombre: string | undefined, letra: string) => !!nombre && llana(nombre).startsWith(llana(letra));

function esAlguno(p: De<'es'>, { juego, plaza }: Mirada): boolean {
  const de = p.jugadores.flatMap((id) => plaza.find((a) => a.id === id) ?? []);
  return p.todos ? de.every((a) => es(juego, a, p.quien)) : de.some((a) => es(juego, a, p.quien));
}

/** Entre dos asientos, ambos incluidos, en el sentido de las agujas del reloj. */
function entre(p: De<'entre'>, { plaza, conQuien }: Mirada): boolean {
  const desde = plaza.findIndex((a) => a.id === p.desde);
  const hasta = plaza.findIndex((a) => a.id === p.hasta);
  if (desde < 0 || hasta < 0) return false;
  const largo = ((hasta - desde + plaza.length) % plaza.length) + 1;
  const tramo = Array.from({ length: largo }, (_, i) => plaza[(desde + i) % plaza.length]);
  return tramo.some((a) => conQuien.includes(a));
}

function eligio(p: De<'eligio'>, { cronica, conQuien }: Mirada): boolean {
  const esaNoche = (noche: number) => p.cuando === 'algunaNoche' || noche === cronica.ultimaNoche;
  return conQuien.some((a) => (cronica.noches.get(a.id) ?? []).some((n) => esaNoche(n.noche) && n.eligio.some((elegidos) => elegidos.includes(p.a))));
}

const RESPUESTAS: { [T in PreguntaPartida['tipo']]: (p: De<T>, mirada: Mirada) => boolean } = {
  enJuego: (_p, { conQuien }) => conQuien.length > 0,
  es: esAlguno,
  inicial: (p, { juego, conQuien }) => conQuien.some((a) => empiezaPor(nombreDe(juego, a), p.letra)),
  silla: (p, { plaza, conQuien }) => conQuien.some((a) => (plaza.indexOf(a) + 1) % 2 === (p.par ? 0 : 1)),
  entre,
  eligio,
};

/**
 * La respuesta de verdad a una pregunta sobre la partida (ver
 * partida/preguntaPartida), con el grimorio y lo apuntado en la crónica (quién
 * eligió a quién).
 */
export function contestarPregunta(juego: SalaDeJuego, cronica: Cronica, p: PreguntaPartida): boolean {
  const plaza = juego.partida.plaza();
  const mirada = { juego, cronica, plaza, conQuien: plaza.filter((a) => es(juego, a, p.quien)) };
  return (RESPUESTAS[p.tipo] as (p: PreguntaPartida, mirada: Mirada) => boolean)(p, mirada);
}
