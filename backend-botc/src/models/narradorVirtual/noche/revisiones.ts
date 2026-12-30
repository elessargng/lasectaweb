import type { DesenlaceDespertar, EnvioDespertar } from '../../partida/despertar';
import type { HabilidadNoche } from '../../partida/DespertarGuiado';
import { habilidadesDelGuion } from '../../partida/habilidades';
import { OK } from '../../partida/habilidades/HabilidadNocturna';
import type { ContextoEtapa } from '../etapas/Etapa';
import { elegirDesenlace } from '../desenlaces';
import { describirEnvio, describirOpcion, describirPersonaje } from '../grimorio';
import { contextoNoche } from '../plazaDeJuego';
import { destapaAlMal, opcionesFalsas, probabilidadVerdad } from './criterioDroison';
import { informacionesFalsas } from './informacionFalsa';
import { ponerRecordatorio } from './requisitos';

/**
 * Lo que revisa el narrador en el despertar guiado (droison, alguien que puede
 * registrar como otro, el Alcalde): su estrategia elige una de las opciones y la
 * manda. Droison, según su estrategia (y lo que aconseja criterioDroison), la de
 * verdad o una falsa con su misma forma. Si lo que ha hecho el demonio puede acabar de
 * varias maneras (el Alcalde), además, decide cuál.
 */
export async function resolverRevision(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<boolean> {
  const desenlaces = fila.avisos.find((a) => a.tipo === 'desenlaces');
  if (desenlaces?.tipo === 'desenlaces') await aplicarDesenlace(ctx, fila.personaje, desenlaces.desenlaces);
  const envio = fila.opciones.length ? ((await droison(ctx, fila)) ?? (await elegirOpcion(ctx, fila))) : OK;
  return (await ctx.plaza.resolverHabilidad(fila.personaje, envio)).ok;
}

/** Una de las respuestas propuestas (la primera es la de verdad; las demás, registrando como otro). */
function elegirOpcion(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<EnvioDespertar> {
  const pregunta = `Qué se le dice a ${describirPersonaje(ctx.juego, fila.personaje)}: alguien puede registrar como otro.`;
  const verdad = (i: number) => (i === 0 ? { rasgos: ['verdad' as const] } : {});
  const opciones = fila.opciones.map((o, i) => ({ clave: `o${i + 1}`, descripcion: describirOpcion(ctx.juego, o), valor: o.envio, ...verdad(i) }));
  return ctx.decidir({ motivo: 'revision', pregunta, sujeto: fila.jugador, opciones });
}

/** Si quien despierta está envenenado o borracho (o null). */
const estadoDroison = (fila: HabilidadNoche) =>
  (fila.avisos.find((a) => a.tipo === 'envenenado' || a.tipo === 'borracho')?.tipo ?? null) as 'envenenado' | 'borracho' | null;

/** La información de verdad: la primera opción. */
const laVerdadera = (fila: HabilidadNoche) => fila.opciones[0].envio;

/** Las falsas que se le pueden dar (ninguna si su personaje no tiene habilidad guiada o no se sabe inventar). */
function falsasPara({ juego }: ContextoEtapa, fila: HabilidadNoche): EnvioDespertar[] {
  const { guion } = juego.partida;
  const habilidad = habilidadesDelGuion(guion.ids()).get(fila.personaje);
  if (!habilidad) return [];
  return informacionesFalsas({ verdadera: laVerdadera(fila), habilidad, ctx: contextoNoche(juego), personajes: guion.actual()?.personajes ?? [] });
}

/** Si se le dice la verdad, con lo que aconseja criterioDroison. */
function decirVerdad(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<boolean> {
  const { juego } = ctx;
  const verdadera = laVerdadera(fila);
  const coste = destapaAlMal(juego, verdadera) ? 'La verdad señala al mal.' : 'La verdad no le cuesta nada al mal.';
  const pregunta = `${describirPersonaje(juego, fila.personaje)} está envenenado o borracho: ¿se le dice la verdad (${describirEnvio(juego, verdadera)})? ${coste}`;
  const probabilidad = probabilidadVerdad(juego, fila.jugador, fila.personaje, verdadera);
  const [si, no] = ['Recibe la información de verdad.', 'Recibe una información falsa.'];
  return ctx.siONo({ motivo: 'droisonVerdad', pregunta, si, no, probabilidad, sujeto: fila.jugador });
}

/** Cuál de las falsas se le da. */
function elegirFalsa(ctx: ContextoEtapa, fila: HabilidadNoche, falsas: EnvioDespertar[]): Promise<EnvioDespertar> {
  const { juego } = ctx;
  const informado = { asiento: fila.jugador, personaje: fila.personaje, verdadera: laVerdadera(fila) };
  const pregunta = `La información falsa que recibe ${describirPersonaje(juego, fila.personaje)} (la de verdad sería: ${describirEnvio(juego, informado.verdadera)}).`;
  return ctx.decidir({ motivo: 'informacionFalsa', pregunta, opciones: opcionesFalsas(juego, informado, falsas), sujeto: fila.jugador });
}

/** Lo dado se apunta en el diario: para ser coherente otras noches y contarlo al revelar. */
function apuntar({ juego }: ContextoEtapa, fila: HabilidadNoche, dada: EnvioDespertar): void {
  const { cronista } = juego.partida;
  const [verdadera, droison] = [laVerdadera(fila), estadoDroison(fila)];
  juego.narrador.paso('noche:informacion', () =>
    cronista.anotar({ tipo: 'informacion', asiento: cronista.asiento(fila.jugador), personaje: fila.personaje, verdadera, dada, droison }),
  );
}

/**
 * Droison: la información de verdad o una falsa (lo que decida su estrategia, con
 * lo que aconseja criterioDroison), y se apunta para ser coherente otras noches.
 * Null si no está droison o no se sabe inventar una falsa.
 */
async function droison(ctx: ContextoEtapa, fila: HabilidadNoche): Promise<EnvioDespertar | null> {
  const falsas = estadoDroison(fila) ? falsasPara(ctx, fila) : [];
  if (!falsas.length) return null;
  const dada = (await decirVerdad(ctx, fila)) ? laVerdadera(fila) : await elegirFalsa(ctx, fila, falsas);
  apuntar(ctx, fila, dada);
  return dada;
}

/** Lo que hace el demonio puede acabar de varias maneras (el Alcalde la rebota): se elige una y se aplica. */
async function aplicarDesenlace(ctx: ContextoEtapa, demonio: string, desenlaces: DesenlaceDespertar[]): Promise<void> {
  const elegido = await elegirDesenlace(ctx, 'El demonio ha atacado: a quién le llega al final.', desenlaces);
  if (elegido.gasta) await ponerRecordatorio(ctx, elegido.gasta.asiento, elegido.gasta.personaje, elegido.gasta.texto);
  if (!elegido.muere) return;
  await ponerRecordatorio(ctx, elegido.muere, demonio, 'Dead');
  await ctx.plaza.cambiarVida(elegido.muere, true, demonio);
}
