import { marcas, type Consulta } from '@lasecta/backend-comun/database/Consulta';

const PARTIDA = ['id', 'fecha', 'guion', 'edicion', 'ganador', 'dias', 'jugadores', 'causas', 'mesa', 'narradoresNombres', 'npcs', 'votaciones', 'diario'];
const PARTICIPANTE = [
  'partidaId', 'userId', 'papel', 'roles', 'rolFinal', 'alineamientoInicial', 'alineamientoFinal', 'gano', 'vivo', 'causas', 'nominaciones', 'nominado', 'votos', 'ejecutado',
];
/** Un INSERT con esas columnas, y los valores de la fila en su orden. */
const insertar = (verbo: string, tabla: string, columnas: string[], fila: Record<string, unknown>): Consulta => ({
  sql: `${verbo} INTO ${tabla} (${columnas.join(', ')}) VALUES (${marcas(columnas.length)})`,
  parametros: columnas.map((c) => fila[c]),
});
const conPrefijo = (prefijo: string, columnas: string[]) => columnas.map((c) => `${prefijo}.${c}`).join(', ');

/** El SQL de las partidas terminadas (sala_partidas) y lo de cada uno en ellas (sala_partidas_participantes). */
export class EstadisticasConsultas {
  /** Una partida con sus participantes. */
  borrar(id: string): Consulta[] {
    return [
      { sql: 'DELETE FROM sala_partidas_participantes WHERE partidaId = ?', parametros: [id] },
      { sql: 'DELETE FROM sala_partidas WHERE id = ?', parametros: [id] },
    ];
  }

  crearPartida(fila: Record<string, unknown>): Consulta {
    return insertar('INSERT', 'sala_partidas', PARTIDA, fila);
  }

  /** Si ya estaba en la partida, no hace nada. */
  crearJugador(fila: Record<string, unknown>): Consulta {
    return insertar('INSERT OR IGNORE', 'sala_partidas_participantes', PARTICIPANTE, fila);
  }

  crearNarrador(partidaId: string, userId: string): Consulta {
    return insertar('INSERT OR IGNORE', 'sala_partidas_participantes', ['partidaId', 'userId', 'papel'], { partidaId, userId, papel: 'narrador' });
  }

  /** Lo de alguien en cada partida, con la partida, de la más reciente a la más antigua. */
  participaciones(userId: string): Consulta {
    const partida = 'p.id AS partidaId, p.fecha, p.guion, p.edicion, p.ganador, p.dias, p.jugadores';
    return {
      sql: `SELECT ${partida}, ${conPrefijo('pp', PARTICIPANTE.slice(2))}
              FROM sala_partidas_participantes pp JOIN sala_partidas p ON p.id = pp.partidaId
             WHERE pp.userId = ? ORDER BY p.fecha DESC`,
      parametros: [userId],
    };
  }

  /** Las partidas en las que ha estado alguien, de la más reciente a la más antigua. */
  partidasDe(userId: string): Consulta {
    return {
      sql: `SELECT ${PARTIDA.join(', ')} FROM sala_partidas
             WHERE id IN (SELECT partidaId FROM sala_partidas_participantes WHERE userId = ?) ORDER BY fecha DESC`,
      parametros: [userId],
    };
  }

  participantesDe(partidas: string[]): Consulta {
    return { sql: `SELECT ${PARTICIPANTE.join(', ')} FROM sala_partidas_participantes WHERE partidaId IN (${marcas(partidas.length)})`, parametros: partidas };
  }

  /** Como jugador. */
  contarPartidas(userId: string): Consulta {
    return { sql: "SELECT COUNT(*) AS n FROM sala_partidas_participantes WHERE userId = ? AND papel = 'jugador'", parametros: [userId] };
  }

  /** Cuántas lleva cada uno (jugando o narrando). */
  jugadores(): Consulta {
    return { sql: 'SELECT userId, COUNT(partidaId) AS partidas FROM sala_partidas_participantes GROUP BY userId', parametros: [] };
  }
}
