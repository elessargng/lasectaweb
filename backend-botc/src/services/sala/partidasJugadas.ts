import type { EntradaDiario } from '../../models/partida/diario';
import { resumenPartida, type RegistroPartida } from '../../models/partida/proyecciones/resumenPartida';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { DependenciasSala } from './puertos';

type Deps = Pick<DependenciasSala, 'guardarPartida' | 'contarPartidas'>;

/** Con una partida más, quien deja de ser novato pierde el pulpito (y se manda la sala). */
async function recontar(juego: SalaDeJuego, contarPartidas: Deps['contarPartidas'], registro: RegistroPartida): Promise<boolean> {
  if (!contarPartidas) return false;
  const { participantes } = juego.sala;
  for (const { userId } of registro.jugadores) participantes.perfiles.cambiarPartidasJugadas(userId, await contarPartidas(userId));
  return true;
}

/**
 * Al revelar el grimorio, la partida se guarda para las estadísticas (sacada de su
 * diario) y se manda la sala (`difundir`) con las partidas jugadas de cada uno al día.
 * Sin dónde guardarla, no se guarda.
 */
export function guardarAlTerminar(juego: SalaDeJuego, deps: Deps, difundir: () => void): void {
  const guardar = deps.guardarPartida;
  if (!guardar) return;
  juego.partida.final.alTerminar = (diario: EntradaDiario[], id: string) => {
    const registro = resumenPartida(id, diario);
    if (!registro) return;
    const hecho = guardar(registro).then(() => recontar(juego, deps.contarPartidas, registro)).then((cambia) => cambia && difundir());
    hecho.catch((err) => console.error('[SALA] No se ha podido guardar la partida:', err));
  };
}
