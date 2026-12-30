import type { HabilidadNoche } from '../../partida/DespertarGuiado';
import { NUM_FAROLES } from '../../partida/alineamiento';
import type { ContextoEtapa } from '../etapas/Etapa';
import { describirPersonaje, opcionesDeAsientos } from '../grimorio';
import { indiceRecordatorio, tipoReal } from '../plazaDeJuego';
import { identidadDe } from '../../partida/Grimorio';
import type { Jugador } from '../../partida/Jugador';
import type { SalaDeJuego } from '../../SalaDeJuego';

/**
 * Lo que falta en el grimorio antes de despertar a alguien, como lo pondría el
 * narrador (con lo que decida su estrategia). Lo que no le toca poner (el «Is The
 * Demon» de la Mujer Escarlata, el «Die Today» del Enterrador sin ejecución), no se
 * pone: ese no despierta.
 */

/** El tipo del personaje que enseña cada recordatorio de «uno de estos dos es…» (Lavandera, Bibliotecario, Investigador). */
const TIPO_DEL_CORRECTO: Record<string, string> = { townsfolk: 'townsfolk', outsider: 'outsider', minion: 'minion' };

/** Pone un recordatorio de un personaje (por su texto) en un asiento. */
export async function ponerRecordatorio(ctx: ContextoEtapa, jugadorId: string, personaje: string, texto: string): Promise<boolean> {
  const indice = indiceRecordatorio(ctx.juego, personaje, texto);
  if (indice < 0) return false;
  return (await ctx.plaza.ponerRecordatorio(jugadorId, personaje, indice)).ok;
}

/** Los buenos del guion que no están en juego. */
function buenosFueraDeJuego({ partida }: SalaDeJuego) {
  const enJuego = new Set(partida.plaza().flatMap((a) => [a.personaje, identidadDe(a)]).filter(Boolean));
  return (partida.guion.actual()?.personajes ?? []).filter((p) => (p.tipo === 'townsfolk' || p.tipo === 'outsider') && !enJuego.has(p.id));
}

/** Entre qué se elige el siguiente farol: sin los ya puestos y con un forastero como mucho. */
function opcionesDeFarol(juego: SalaDeJuego, libres: ReturnType<typeof buenosFueraDeJuego>, faroles: string[]) {
  const forasteros = libres.filter((p) => p.tipo === 'outsider').length;
  const conForastero = faroles.some((f) => juego.partida.guion.personaje(f)?.tipo === 'outsider');
  const deForastero = (tipo: string) => (tipo === 'outsider' ? { rasgos: ['forastero' as const], peso: 1 / forasteros } : {});
  return libres
    .filter((p) => !faroles.includes(p.id) && !(conForastero && p.tipo === 'outsider'))
    .map((p) => ({ clave: p.id, descripcion: describirPersonaje(juego, p.id), valor: p.id, ...deForastero(p.tipo) }));
}

/** Los faroles que decide su estrategia, de uno en uno. */
async function elegirFaroles(ctx: ContextoEtapa): Promise<string[]> {
  const libres = buenosFueraDeJuego(ctx.juego);
  const faroles: string[] = [];
  for (let i = 0; i < NUM_FAROLES; i++) {
    const opciones = opcionesDeFarol(ctx.juego, libres, faroles);
    if (!opciones.length) break;
    faroles.push(await ctx.decidir({ motivo: 'farol', pregunta: `El farol ${i + 1} del demonio: un personaje bueno que no está en juego por el que hacerse pasar.`, opciones }));
  }
  return faroles;
}

/**
 * Los faroles del demonio, si faltan: buenos que no están en juego, de uno en
 * uno, con un forastero como mucho (al azar, los forasteros pesan entre todos lo
 * que un aldeano). Lo decide su estrategia.
 */
export async function ponerFaroles(ctx: ContextoEtapa): Promise<boolean> {
  if (ctx.juego.partida.faroles.faroles().filter(Boolean).length >= NUM_FAROLES) return false;
  const faroles = await elegirFaroles(ctx);
  for (const [posicion, personajeId] of faroles.entries()) await ctx.plaza.prepararFarol(posicion, personajeId);
  return faroles.length > 0;
}

/** Le despierta y le dice «cero» (no hay nadie que enseñarle). La fila no queda hecha: no hace falta. */
async function decirCero(ctx: ContextoEtapa, jugadorId: string): Promise<false> {
  if ((await ctx.plaza.despertar(jugadorId)).ok) await ctx.plaza.enviarDespertar(jugadorId, { ficha: 'cero' });
  return false;
}

/** Un recordatorio que falta: de qué personaje y con qué texto. */
interface Falta {
  personaje: string;
  texto: string;
}

/** Quién pide el recordatorio, entre quiénes se elige y el «correcto» ya elegido (el «Wrong» no puede caer en el mismo). */
interface Reparto {
  ctx: ContextoEtapa;
  jugadores: readonly Jugador[];
  yo: Jugador | undefined;
  otros: Jugador[];
  correcto: Jugador | null;
}

/** A quién se le pone: un jugador, nadie (no le toca) o «cero» (no hay nadie que enseñarle). */
type Elector = (reparto: Reparto, falta: Falta) => Promise<Jugador | null | 'cero'>;

/** La Pitonisa: un bueno cualquiera (puede ser ella). */
const elegirRedHerring: Elector = async ({ ctx, jugadores }) => {
  const buenos = jugadores.filter((a) => ctx.juego.partida.grimorio.fichas.alineamiento(a) !== 'malvado');
  if (!buenos.length) return null;
  const pregunta = 'El Red Herring de la Pitonisa: un jugador bueno que le saldrá como el demonio.';
  return ctx.decidir({ motivo: 'redHerring', pregunta, opciones: opcionesDeAsientos(ctx.juego, buenos) });
};

/** El jugador de verdad que se le enseña. Nadie de ese tipo (el Bibliotecario sin forasteros, aunque haya un Espía): «cero». */
const elegirCorrecto: Elector = async (reparto, { personaje, texto }) => {
  const { ctx, yo, otros } = reparto;
  const deEseTipo = otros.filter((a) => tipoReal(ctx.juego, a) === TIPO_DEL_CORRECTO[texto.toLowerCase()]);
  if (!deEseTipo.length && yo) return 'cero';
  const pregunta = `El jugador de verdad que se le enseña a ${describirPersonaje(ctx.juego, personaje)} («${texto}»).`;
  reparto.correcto = await ctx.decidir({ motivo: 'correcto', pregunta, opciones: opcionesDeAsientos(ctx.juego, deEseTipo), sujeto: yo?.id });
  return reparto.correcto;
};

/** El otro jugador que se le enseña, que no es ese personaje. */
const elegirIncorrecto: Elector = async ({ ctx, yo, otros, correcto }, { personaje }) => {
  const posibles = otros.filter((a) => a.id !== correcto?.id && !a.recordatorios.some((r) => r.personaje === personaje));
  if (!posibles.length) return null;
  const pregunta = `El otro jugador que se le enseña a ${describirPersonaje(ctx.juego, personaje)}, que no es ese personaje («Wrong»).`;
  return ctx.decidir({ motivo: 'incorrecto', pregunta, opciones: opcionesDeAsientos(ctx.juego, posibles), sujeto: yo?.id });
};

/** Quién elige según el texto del recordatorio (los que no se saben poner, nadie). */
function electorDe(texto: string): Elector | undefined {
  const clave = texto.toLowerCase();
  if (clave === 'red herring') return elegirRedHerring;
  if (TIPO_DEL_CORRECTO[clave]) return elegirCorrecto;
  return clave === 'wrong' ? elegirIncorrecto : undefined;
}

function repartoDe(ctx: ContextoEtapa, fila: HabilidadNoche): Reparto {
  const jugadores = ctx.juego.partida.plaza();
  return { ctx, jugadores, yo: jugadores.find((a) => a.id === fila.jugador), otros: jugadores.filter((a) => a.id !== fila.jugador), correcto: null };
}

/** Los recordatorios que faltan, el correcto antes que el «Wrong». */
const faltanPorOrden = (fila: HabilidadNoche): Falta[] =>
  fila.avisos.flatMap((a) => (a.tipo === 'faltaRecordatorio' ? [a] : [])).sort((a, b) => Number(a.texto === 'Wrong') - Number(b.texto === 'Wrong'));

/**
 * Cumple lo que falta de una fila del orden de noche. Devuelve si ha puesto algo
 * (y entonces se vuelve a preparar) o false si no le toca (esa fila no se despierta).
 */
export async function cumplirRequisitos(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<boolean> {
  const faroles = fila.avisos.some((a) => a.tipo === 'faltanFaroles') && (await ponerFaroles(ctx));
  return ponerLoQueFalta(repartoDe(ctx, fila), fila, faroles);
}

/** Pone los recordatorios que faltan, uno a uno, hasta el primero que no se sepa o no se pueda poner. */
async function ponerLoQueFalta(reparto: Reparto, fila: HabilidadNoche, faroles: boolean): Promise<boolean> {
  let puesto = faroles;
  for (const falta of faltanPorOrden(fila)) {
    const elegido = (await electorDe(falta.texto)?.(reparto, falta)) ?? null;
    if (elegido === 'cero') return decirCero(reparto.ctx, fila.jugador);
    if (!elegido || !reparto.yo) return puesto;
    puesto = (await ponerRecordatorio(reparto.ctx, elegido.id, falta.personaje, falta.texto)) || puesto;
  }
  return puesto;
}
