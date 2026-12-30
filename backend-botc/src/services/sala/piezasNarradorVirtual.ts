import { BolsasRecientesModel } from '../../models/sala/BolsasRecientesModel';
import { temporizadorReal, type Azar, type BolsasRecientes, type ModelosNarrador, type Narrador, type Temporizador, type Voz } from '../../models/narradorVirtual/puertos';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { DifusionSala } from './DifusionSala';
import { NarradorIA } from './NarradorIA';
import { plazaDelNarrador } from './plazaNarrador';
import type { DependenciasSala } from './puertos';

/** Lo que usa el narrador virtual de una sala (lo monta `piezasNarradorVirtual`). */
export interface PiezasMotor {
  juego: SalaDeJuego;
  /** La plaza del narrador virtual con ese participante. */
  plazaDe: (participanteId: string) => Narrador;
  voz: Voz;
  temporizador: Temporizador;
  /** Manda la sala a todos (lo que cambia el propio narrador virtual sin pasar por una acción: su etapa). */
  difundir: () => void;
  azar: Azar;
  /** Para Jarvis (sin esto, no se puede añadir). */
  modelos: ModelosNarrador | null;
  /** Las bolsas de las últimas partidas de quien lo añade (sin esto, no se tienen en cuenta). */
  bolsas: BolsasRecientes | null;
}

/** De dónde salen las piezas del narrador virtual de una sala. */
export interface OrigenPiezas {
  juego: SalaDeJuego;
  deps: DependenciasSala;
  difusion: DifusionSala;
}

type Cuentas = (participanteId: string) => string | null;

/** Con su cuenta, lo hace; sin ella, lo que toca a quien no tiene. */
const conCuenta = <T>(cuenta: string | null, hacer: (cuenta: string) => Promise<T>, sinCuenta: T): Promise<T> =>
  cuenta ? hacer(cuenta) : Promise.resolve(sinCuenta);

/** Jarvis: con el modelo de la cuenta de quien lo añade, ya comprobado. Sin modelos de IA, no hay Jarvis. */
function modelosDe({ modelosIA }: DependenciasSala, cuentaDe: Cuentas): ModelosNarrador | null {
  if (!modelosIA) return null;
  const modeloDeCuenta = async (cuenta: string) => NarradorIA.para(await modelosIA(cuenta));
  const sinCuenta: Awaited<ReturnType<typeof modeloDeCuenta>> = 'Para añadir a Jarvis necesitas una cuenta.';
  return { modeloDe: (participanteId) => conCuenta(cuentaDe(participanteId), modeloDeCuenta, sinCuenta), modeloDeCuenta };
}

/** Las bolsas recientes, de la cuenta de quien lo añade. Sin dónde guardarlas, no se tienen en cuenta. */
function bolsasDe({ bolsasRecientes }: DependenciasSala, cuentaDe: Cuentas): BolsasRecientes | null {
  if (!bolsasRecientes) return null;
  const bolsas = new BolsasRecientesModel(bolsasRecientes);
  return {
    de: (id) => conCuenta(cuentaDe(id), (cuenta) => bolsas.de(cuenta), [] as string[][]),
    apuntar: (id, personajes) => conCuenta(cuentaDe(id), (cuenta) => bolsas.apuntar(cuenta, personajes), undefined),
  };
}

/** Lo que dice se oye en toda la sala (y se ve: la sala se manda). */
const vozDe = (difusion: DifusionSala): PiezasMotor['voz'] => ({
  decir: (texto) => {
    difusion.canal.voz(texto);
    difusion.difundir();
  },
});

/**
 * Lo que usa el narrador virtual de una sala: actúa como un narrador más, por los
 * mismos casos de uso (y permisos), y lo que hace se manda a todos.
 */
export function piezasNarradorVirtual({ juego, deps, difusion }: OrigenPiezas): PiezasMotor {
  const cuentaDe: Cuentas = (participanteId) => juego.sala.participantes.cuentaDe(participanteId);
  const deLaSala = { juego, azar: deps.azar, voz: vozDe(difusion), difundir: difusion.alCambiar, temporizador: deps.relojNarradorVirtual ?? temporizadorReal };
  const plazaDe = plazaDelNarrador({ juego, alCambiar: difusion.alCambiar, guiones: deps.guiones });
  return { ...deLaSala, plazaDe, modelos: modelosDe(deps, cuentaDe), bolsas: bolsasDe(deps, cuentaDe) };
}
