import { habilidadesDelGuion } from '../../partida/habilidades';
import { opcionesDeAsientos } from '../grimorio';
import { malvadosSeConocen } from '../../partida/habilidades/malvados';
import { contextoNoche, tipoReal, vivo } from '../plazaDeJuego';
import { Amanecer } from '../noche/Amanecer';
import { EntendidosDeNoche } from '../noche/EntendidosDeNoche';
import { Cancelada, EsperasDeNoche } from '../noche/EsperasDeNoche';
import { FilasDeNoche } from '../noche/FilasDeNoche';
import { planificarNoche } from '../noche/planificarNoche';
import { ponerFaroles, ponerRecordatorio } from '../noche/requisitos';
import { heredadosADemonio } from '../final/comprobarFinal';
import type { ContextoEtapa, Etapa } from './Etapa';

/** Lo que espera en cada paso de la hoja de noche, esté o no en juego (ms, al azar): que la duración no delate qué roles hay. */
const ESPERA_PASO = { min: 2000, max: 6000 };

type FueraDeLaBolsa = ReturnType<ContextoEtapa['fueraDeLaBolsa']>[number];

/**
 * La noche del narrador virtual. Va por tramos (ver planificarNoche): en cada uno,
 * espera un rato al azar por cada paso de la hoja de noche (esté o no en juego) y
 * despierta a la vez a los del tramo (ver FilasDeNoche); pasa al siguiente cuando
 * todos están hechos. Al acabar, cuando todos los despertados han contestado
 * «Entendido» (ver EntendidosDeNoche), amanece (ver Amanecer).
 */
export class Noche implements Etapa {
  readonly id = 'noche' as const;
  private readonly esperas = new EsperasDeNoche();
  private readonly entendidos = new EntendidosDeNoche(this.esperas);
  private readonly filas = new FilasDeNoche(this.esperas, this.entendidos);
  private readonly amanecer = new Amanecer(this.esperas);

  /** `retomada`: se retoma tras un reinicio (lo de la primera noche que ya se hizo no se repite). */
  constructor(private readonly retomada = false) {}

  /** Sin esperar: la noche dura lo que tarden en elegir. */
  async alEntrar(ctx: ContextoEtapa): Promise<void> {
    void this.correr(ctx).catch((e) => {
      if (!(e instanceof Cancelada)) console.error('[NARRADOR VIRTUAL] La noche se ha parado:', e);
    });
  }

  async alCambiar(): Promise<void> {
    this.esperas.alCambiar();
  }

  alSalir(): void {
    this.esperas.dejar();
  }

  private async correr(ctx: ContextoEtapa): Promise<void> {
    const primera = ctx.juego.partida.fases.actual().numero === 1;
    if (primera && !this.retomada) await this.ponerQuienCreeSerOtro(ctx);
    for (const { personajes } of this.plan(ctx, primera)) await this.tramo(ctx, personajes);
    await this.entendidos.esperar(ctx);
    await this.amanecer.amanecer(ctx);
  }

  private plan(ctx: ContextoEtapa, primera: boolean) {
    const { guion } = ctx.juego.partida;
    const actual = guion.actual();
    return planificarNoche({
      orden: (primera ? actual?.primeraNoche : actual?.otrasNoches) ?? [],
      primera,
      habilidades: habilidadesDelGuion((actual?.personajes ?? []).map((p) => p.id)),
      tipoDe: (id) => guion.personaje(id)?.tipo,
    });
  }

  /**
   * Un tramo de la noche. En una teensy (menos de 7 jugadores) el demonio no recibe faroles;
   * antes de que despierte el demonio, la Mujer Escarlata que lo ha heredado ya es el Imp;
   * y si el Imp se ha elegido a sí mismo, el nuevo es uno de los esbirros vivos.
   */
  private async tramo(ctx: ContextoEtapa, personajes: string[]): Promise<void> {
    const { partida } = ctx.juego;
    for (let paso = 0; paso < personajes.length; paso++) await this.esperas.dormir(ctx, this.esperaDePaso(ctx));
    if (personajes.includes('demonios') && malvadosSeConocen(contextoNoche(ctx.juego))) await ponerFaroles(ctx);
    if (personajes.some((p) => partida.guion.personaje(p)?.tipo === 'demon')) await heredadosADemonio(ctx);
    await Promise.all(personajes.map((p) => this.filas.resolver(ctx, p)));
    if (partida.guiado.nuevoImp()) await this.elegirNuevoImp(ctx);
    this.esperas.seguirSiNoCancelada();
  }

  private esperaDePaso(ctx: ContextoEtapa): number {
    return ESPERA_PASO.min + Math.floor(ctx.azar() * (ESPERA_PASO.max - ESPERA_PASO.min));
  }

  /**
   * La primera noche, por cada uno de los que no van en la bolsa y creen ser otro
   * (el Borracho, ver ReglaPersonaje.creeSerOtro): su recordatorio a quien tiene la
   * ficha que cree ser (elegida con la bolsa); si no se eligió, a uno de ese tipo
   * que se decide.
   */
  private async ponerQuienCreeSerOtro(ctx: ContextoEtapa): Promise<void> {
    for (const fuera of ctx.fueraDeLaBolsa()) {
      const como = ctx.juego.partida.reglas.creeSerOtro(fuera.personaje);
      const quien = como && (await this.quienLoEs(ctx, fuera, como.tipo));
      if (como && quien) await ponerRecordatorio(ctx, quien, fuera.personaje, como.recordatorio);
    }
  }

  private async quienLoEs(ctx: ContextoEtapa, fuera: FueraDeLaBolsa, tipo: string): Promise<string | undefined> {
    const { partida } = ctx.juego;
    const candidatos = partida.plaza().filter((a) => a.personaje && partida.guion.personaje(a.personaje)?.tipo === tipo);
    const elQueCreeSer = candidatos.find((a) => a.personaje === fuera.creeSer);
    if (elQueCreeSer || !candidatos.length) return elQueCreeSer?.id;
    const nombre = partida.guion.personaje(fuera.personaje)?.nombre ?? fuera.personaje;
    const pregunta = `${nombre}: quién lo es en realidad (cree ser el personaje de su ficha).`;
    return (await ctx.decidir({ motivo: 'creeSerOtro', pregunta, opciones: opcionesDeAsientos(ctx.juego, candidatos) })).id;
  }

  private async elegirNuevoImp(ctx: ContextoEtapa): Promise<void> {
    const esbirros = ctx.juego.partida.plaza().filter((a) => vivo(a) && tipoReal(ctx.juego, a) === 'minion');
    if (!esbirros.length) return;
    const pregunta = 'El Imp se ha matado: el esbirro vivo que pasa a ser el nuevo Imp.';
    const nuevo = await ctx.decidir({ motivo: 'nuevoImp', pregunta, opciones: opcionesDeAsientos(ctx.juego, esbirros) });
    await ctx.plaza.nuevoImp(nuevo.id);
  }
}
