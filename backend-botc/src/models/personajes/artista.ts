import {
  describirPreguntaPartida,
  leerPreguntaPartida,
  MAX_PREGUNTA_LIBRE,
  type PreguntaPartida,
  type RespuestaPregunta,
} from '../partida/preguntaPartida';
import { droison } from './ReglaPersonaje';
import type { ContextoEtapa } from '../narradorVirtual/etapas/Etapa';
import { contextoNoche, nombreDeAsiento } from '../narradorVirtual/plazaDeJuego';
import { contestarPregunta } from '../narradorVirtual/contestarPregunta';
import { cronicaDe } from '../narradorVirtual/final/cronica';
import { ponerRecordatorio } from '../narradorVirtual/noche/requisitos';
import { identidadDe } from '../partida/Grimorio';
import { diaVirtual } from '../narradorVirtual/dia/reglasDia';
import type { Jugador } from '../partida/Jugador';
import type { SalaDeJuego } from '../SalaDeJuego';
import type { DeclaracionDia } from './DeclaracionDia';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/** Quien pregunta: su asiento, si es el Artista o cree serlo (el Borracho que lleva su ficha: como un Artista borracho), si está sano, y cómo se le describe. */
interface Preguntador {
  asiento: Jugador;
  creeSerlo: boolean;
  sano: boolean;
  quien: string;
}

/** La pregunta en palabras y, si está montada con piezas, leída. */
interface Pregunta {
  enPalabras: string;
  leida: PreguntaPartida | null;
}

/** Lo que se puede contestar a una pregunta libre. */
const RESPUESTAS_LIBRES = [
  { clave: 'si', descripcion: 'Contestar que sí.', valor: 'si' as const, peso: 0 },
  { clave: 'no', descripcion: 'Contestar que no.', valor: 'no' as const, peso: 0 },
  { clave: 'reformular', descripcion: 'Pedir que la reformule (no la puedes contestar con sí o no o con lo que sabes).', valor: 'reformular' as const },
];

function preguntador(juego: SalaDeJuego, asiento: Jugador): Preguntador {
  const esArtista = identidadDe(asiento) === 'artist';
  const sano = esArtista && !droison(contextoNoche(juego), asiento);
  const como = sano ? 'el Artista, sano' : esArtista ? 'el Artista, envenenado o borracho' : `cree ser el Artista, pero es ${identidadDe(asiento) ?? 'nadie'}`;
  return { asiento, creeSerlo: esArtista || asiento.personaje === 'artist', sano, quien: `${nombreDeAsiento(juego, asiento.id)} (${como})` };
}

function leerPregunta(juego: SalaDeJuego, datos: unknown): { error: string } | Pregunta {
  const { texto, pregunta } = (datos as { texto?: unknown; pregunta?: unknown } | null) ?? {};
  return typeof texto === 'string' ? preguntaLibre(texto) : preguntaMontada(juego, pregunta);
}

function preguntaLibre(texto: string): { error: string } | Pregunta {
  const enPalabras = texto.trim();
  if (!enPalabras) return { error: 'Escribe la pregunta.' };
  if (enPalabras.length > MAX_PREGUNTA_LIBRE) return { error: `La pregunta no puede pasar de ${MAX_PREGUNTA_LIBRE} letras.` };
  return { enPalabras, leida: null };
}

function preguntaMontada(juego: SalaDeJuego, pregunta: unknown): { error: string } | Pregunta {
  const { partida } = juego;
  const leida = leerPreguntaPartida(pregunta, partida.plaza().map((a) => a.id), (partida.guion.actual()?.personajes ?? []).map((p) => p.id));
  if (!leida) return { error: 'Esa pregunta no se entiende.' };
  const nombres = { jugador: (id: string) => nombreDeAsiento(juego, id), personaje: (id: string) => partida.guion.personaje(id)?.nombre ?? id };
  return { enPalabras: describirPreguntaPartida(leida, nombres), leida };
}

/** A quien no es el Artista ni cree serlo, una broma; una pregunta libre la contesta su estrategia, y una montada, la verdad (o lo que decida, si no está sano). */
async function contestar(ctx: ContextoEtapa, quien: Preguntador, pregunta: Pregunta): Promise<RespuestaPregunta> {
  if (!quien.creeSerlo) return 'broma';
  return pregunta.leida ? contestarMontada(ctx, quien, pregunta.enPalabras, pregunta.leida) : contestarLibre(ctx, quien, pregunta.enPalabras);
}

/** «Tonto y tú» no entiende una pregunta libre: solo puede pedir que la reformule. */
function contestarLibre(ctx: ContextoEtapa, { quien, asiento }: Preguntador, enPalabras: string): Promise<RespuestaPregunta> {
  return ctx.decidir<RespuestaPregunta>({ motivo: 'artista', pregunta: `${quien} pregunta: «${enPalabras}»`, sujeto: asiento.id, opciones: RESPUESTAS_LIBRES });
}

async function contestarMontada(ctx: ContextoEtapa, { quien, asiento, sano }: Preguntador, enPalabras: string, leida: PreguntaPartida): Promise<RespuestaPregunta> {
  const verdad = contestarPregunta(ctx.juego, cronicaDe(ctx.juego), leida);
  if (sano) return verdad ? 'si' : 'no';
  const pregunta = `${quien} pregunta: «${enPalabras}» (la verdad: ${verdad ? 'sí' : 'no'}).`;
  const si = await ctx.siONo({ motivo: 'artistaSinHabilidad', pregunta, sujeto: asiento.id, si: 'Contestar que sí.', no: 'Contestar que no.' });
  return si ? 'si' : 'no';
}

/** Se apunta la pregunta y, si se contesta, se gasta: quien lleva la ficha del Artista pierde su habilidad («No Ability»). */
async function gastar(ctx: ContextoEtapa, { asiento, creeSerlo }: Preguntador, jugador: string, hecho: { pregunta: string; respuesta: RespuestaPregunta }): Promise<void> {
  const { narrador, partida } = ctx.juego;
  narrador.paso(`declarar:${deDia.id}`, () => partida.cronista.anotar({ tipo: 'artista', asiento: partida.cronista.asiento(asiento.id), ...hecho }));
  if (hecho.respuesta === 'reformular') return;
  if (creeSerlo) await ponerRecordatorio(ctx, asiento.id, 'artist', 'No Ability');
  narrador.paso(`declarar:${deDia.id}`, () => partida.declaraciones.apuntar(deDia.id, jugador));
}

/**
 * La pregunta del Artista (una vez por partida y persona, lo sea o no, como el
 * disparo del Exterminador). A quien no es el Artista ni cree serlo (el Borracho
 * con su ficha sí lo cree), una respuesta de broma («broma»). Al que lo es o lo
 * cree: libre (con Jarvis), la contesta su estrategia, que puede pedir que la
 * reformule; «Tonto y tú» siempre lo pide, porque no la entiende. Montada con
 * piezas (ver partida/preguntaPartida): al Artista de verdad y sano se le
 * contesta la verdad, mirando el grimorio; al envenenado, borracho o Borracho, sí
 * o no, lo que decida su estrategia. Si se contesta, se gasta: quien lleva la ficha
 * del Artista pierde su habilidad («No Ability»).
 */
export async function preguntarComoArtista(ctx: ContextoEtapa, jugador: string, datos: unknown): Promise<{ error: string } | { respuesta: RespuestaPregunta }> {
  const asiento = ctx.juego.partida.jugadorDe(jugador);
  if (!asiento) return { error: 'No estás sentado.' };
  const pregunta = leerPregunta(ctx.juego, datos);
  if ('error' in pregunta) return pregunta;
  const quien = preguntador(ctx.juego, asiento);
  const respuesta = await contestar(ctx, quien, pregunta);
  await gastar(ctx, quien, jugador, { pregunta: pregunta.enPalabras, respuesta });
  return { respuesta };
}

/**
 * Preguntar como Artista: de día, vivo, una vez por partida y persona (salvo que
 * le pida que la reformule). En privado: no se cuenta a la plaza. datos: { texto }
 * (libre) o { pregunta } (montada, ver partida/preguntaPartida); contesta en
 * `valor`: 'si', 'no' o 'reformular'.
 */
const deDia: DeclaracionDia = {
  id: 'artista',
  personaje: 'artist',
  publica: false,
  puede: (juego, yo) => {
    const { partida } = juego;
    const jugador = partida.jugadorDe(yo.id);
    return !!diaVirtual(juego) && !!jugador && !jugador.muerto && !partida.declaraciones.hecha(deDia.id, yo.id);
  },
  noPuede: ({ partida }, yo) =>
    partida.declaraciones.hecha(deDia.id, yo.id) ? 'Ya has hecho tu pregunta de Artista.' : 'Ahora no se puede preguntar como Artista.',
  async declarar(ctx, yo, datos) {
    const r = await preguntarComoArtista(ctx, yo, datos);
    return 'error' in r ? r : { valor: r.respuesta };
  },
};

export const artista: DefinicionPersonaje = { deDia };
