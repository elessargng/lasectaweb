import { droison } from './ReglaPersonaje';
import type { ContextoEtapa } from '../narradorVirtual/etapas/Etapa';
import { apuntarCausa } from '../narradorVirtual/final/cronica';
import { comprobarFinal, esDemonio, type Ganador } from '../narradorVirtual/final/comprobarFinal';
import { decirYEsperar } from '../narradorVirtual/decirYEsperar';
import { FRASES } from '../narradorVirtual/frases';
import { contextoNoche, nombreDeAsiento } from '../narradorVirtual/plazaDeJuego';
import { ponerRecordatorio } from '../narradorVirtual/noche/requisitos';
import { abrirPatosos } from './patoso';
import { identidadDe } from '../partida/Grimorio';
import type { Jugador } from '../partida/Jugador';
import type { SalaDeJuego } from '../SalaDeJuego';
import { diaVirtual } from '../narradorVirtual/dia/reglasDia';
import { otroJugador, type DeclaracionDia } from './DeclaracionDia';
import { elegirDesenlace } from '../narradorVirtual/desenlaces';
import { desenlaceDespertar } from './Objetivo';
import type { DefinicionPersonaje } from './DefinicionPersonaje';

/**
 * Un jugador se declara Exterminador y dispara a otro (una vez por partida y
 * persona, lo sea o no). Solo mata si es de verdad el Exterminador, sano, y el
 * otro registra como demonio (si puede registrar o no, lo decide su estrategia; ver Percepcion).
 * Si le alcanza, muere a quien le llegue (ver Objetivo). El Exterminador de verdad
 * pierde su habilidad («No Ability»). Devuelve quién muere (o null); la muerte no se
 * pone aquí, sino al contarlo (ver contarDisparo).
 */
export async function exterminar(ctx: ContextoEtapa, tirador: string, jugadorId: string): Promise<string | null> {
  const { juego } = ctx;
  const desde = juego.partida.jugadorDe(tirador);
  const objetivo = juego.partida.plaza().find((a) => a.id === jugadorId);
  if (!desde || !objetivo) return null;
  const esExterminador = identidadDe(desde) === 'slayer' && !droison(contextoNoche(juego), desde);
  const alcanza = await registraComoDemonio(ctx, objetivo, esExterminador);
  await gastarDisparo(ctx, desde, tirador);
  return esExterminador && !objetivo.muerto && alcanza ? aQuienLeLlega(ctx, objetivo) : null;
}

/** Si el objetivo registra como demonio; al Exterminador de verdad, si puede registrar o no, lo decide su estrategia. */
async function registraComoDemonio(ctx: ContextoEtapa, objetivo: Jugador, esExterminador: boolean): Promise<boolean> {
  const demonio = contextoNoche(ctx.juego).percepcion(objetivo).esDemonio();
  if (!esExterminador || demonio.length <= 1) return demonio[0];
  const nombre = nombreDeAsiento(ctx.juego, objetivo.id);
  const pregunta = `El Exterminador dispara a ${nombre}, que puede registrar como demonio: ¿registra como tal?`;
  return ctx.siONo({ motivo: 'registraComoDemonio', pregunta, si: `Registra como demonio: ${nombre} muere.`, no: 'No registra como demonio: no pasa nada.' });
}

/** El disparo se gasta: una vez por partida y persona; el Exterminador de verdad pierde su habilidad. */
async function gastarDisparo(ctx: ContextoEtapa, desde: Jugador, tirador: string): Promise<void> {
  if (identidadDe(desde) === 'slayer') await ponerRecordatorio(ctx, desde.id, 'slayer', 'No Ability');
  ctx.juego.narrador.paso(`declarar:${deDia.id}`, () => ctx.juego.partida.declaraciones.apuntar(deDia.id, tirador));
}

async function aQuienLeLlega(ctx: ContextoEtapa, objetivo: Jugador): Promise<string | null> {
  const desenlaces = contextoNoche(ctx.juego).objetivo(objetivo).recibe({ origen: 'habilidad', personaje: 'slayer', efecto: 'matar' }).map(desenlaceDespertar);
  const { muere, gasta } = await elegirDesenlace(ctx, `El Exterminador alcanza a ${nombreDeAsiento(ctx.juego, objetivo.id)}: a quién le llega al final.`, desenlaces);
  if (gasta) await ponerRecordatorio(ctx, gasta.asiento, gasta.personaje, gasta.texto);
  return muere;
}

/** Muere de un disparo del Exterminador: ya no nomina (queda listo para la noche) y puede declararse Patoso hasta el amanecer. */
export async function morirDeUnDisparo(ctx: ContextoEtapa, jugadorId: string): Promise<void> {
  const { juego } = ctx;
  const objetivo = juego.partida.plaza().find((a) => a.id === jugadorId);
  if (!objetivo) return;
  await ctx.plaza.cambiarVida(jugadorId, true, 'slayer');
  abrirPatosos(juego, [jugadorId], 'amanecer');
  const narrador = juego.narrador.actual();
  const ocupante = objetivo.participanteId;
  if (narrador && ocupante && !narrador.listos.includes(ocupante)) juego.narrador.actualizar({ listos: [...narrador.listos, ocupante] });
}

/**
 * Lo cuenta con pausas: «Pepe se declara exterminador y dispara a Juan y…»; si
 * muere alguien (`muere`), entonces se le pone la muerte y «Juan muere.»; y al final «La partida
 * continúa.» o, si se acaba (sin demonio, salvo que lo herede la Mujer Escarlata),
 * el ganador para revelar. Lo que tarda cada parte se espera antes de seguir.
 */
export async function contarDisparo(ctx: ContextoEtapa, tirador: string, jugadorId: string, muere: string | null): Promise<Ganador | null> {
  const { juego } = ctx;
  const desde = juego.partida.jugadorDe(tirador);
  if (!desde) return null;
  apuntarDisparo(juego, [desde.id, jugadorId], muere !== null);
  await decirYEsperar(ctx, FRASES.disparo(nombreDeAsiento(juego, desde.id), nombreDeAsiento(juego, jugadorId)));
  const ganador = muere ? await contarMuerte(ctx, muere) : null;
  if (!ganador) ctx.decir(FRASES.partidaContinua());
  return ganador;
}

function apuntarDisparo(juego: SalaDeJuego, [desde, objetivo]: [string, string], muere: boolean): void {
  const { cronista } = juego.partida;
  juego.narrador.paso(`declarar:${deDia.id}`, () => cronista.anotar({ tipo: 'exterminador', asiento: cronista.asiento(desde), objetivo: cronista.asiento(objetivo), muere }));
}

/** Se le pone la muerte y se dice. Si ha matado al demonio y con eso se acaba: el logro del Exterminador. */
async function contarMuerte(ctx: ContextoEtapa, muere: string): Promise<Ganador | null> {
  const { juego } = ctx;
  const muerto = juego.partida.plaza().find((a) => a.id === muere);
  const demonio = !!muerto && esDemonio(juego, muerto);
  await morirDeUnDisparo(ctx, muere);
  const ganador = await comprobarFinal(ctx);
  if (demonio && ganador === 'bueno') apuntarCausa(juego, 'slayer');
  await decirYEsperar(ctx, FRASES.muere(nombreDeAsiento(juego, muere)));
  return ganador;
}

/** Disparar como Exterminador: de día, sin nominación en marcha, una vez por partida y persona. datos: { jugadorId }. */
const deDia: DeclaracionDia = {
  id: 'exterminar',
  personaje: 'slayer',
  publica: true,
  puede: (juego, yo) => {
    const { partida } = juego;
    return !!diaVirtual(juego) && !!partida.jugadorDe(yo.id) && !partida.declaraciones.hecha(deDia.id, yo.id) && !partida.nominaciones.nominacion();
  },
  noPuede: ({ partida }, yo) => (partida.declaraciones.hecha(deDia.id, yo.id) ? 'Ya has disparado en esta partida.' : 'Ahora no se puede disparar.'),
  async declarar(ctx, yo, datos) {
    const elegido = otroJugador(ctx.juego, yo, datos, 'No puedes dispararte a ti.');
    if ('error' in elegido) return elegido;
    const muere = await exterminar(ctx, yo, elegido.jugadorId);
    return { contar: () => contarDisparo(ctx, yo, elegido.jugadorId, muere) };
  },
};

export const exterminador: DefinicionPersonaje = { deDia };
