import type { EntradasSala } from './EntradasSala';
import { esNovato, limpiarNombreSala } from './participante';

/** Cómo se ve y se oye cada uno en la sala: su nombre, su avatar, su sonido y si es novato. */
export class PerfilesSala {
  constructor(private readonly entradas: EntradasSala) {}

  /** Su nombre de usuario (o de entrada, si es invitado), sin alias. */
  nombreBase(id: string): string | undefined {
    return this.entradas.porId(id)?.nombreBase;
  }

  /** Si otro participante ya se muestra con ese nombre (sin distinguir mayúsculas). */
  nombreOcupado(nombre: string, salvoId: string): boolean {
    return this.entradas.nombreUsado(nombre, (p) => p.id !== salvoId);
  }

  renombrar(id: string, nombre: string): void {
    const participante = this.entradas.participante(id);
    if (participante) participante.nombre = nombre;
  }

  /**
   * Cambia el nombre con el que se le ve (limpio: ver limpiarNombreSala). Vacío, vuelve
   * al de su cuenta (los invitados no tienen). Nadie más puede llevarlo. Devuelve el error, si lo hay.
   */
  elegirNombre(id: string, pedido: string): string | null {
    const participante = this.entradas.participante(id);
    if (!participante) return 'No estás en la sala.';
    const nombre = limpiarNombreSala(pedido) || (participante.persona.tipo === 'usuario' ? (this.nombreBase(id) ?? '') : '');
    if (!nombre) return 'Escribe un nombre.';
    if (this.nombreOcupado(nombre, id)) return `Ya hay alguien llamado ${nombre} en la sala.`;
    participante.nombre = nombre;
    return null;
  }

  /** `elegido` null: vuelve al por defecto (el de su cuenta, o el logo si es invitado). */
  cambiarAvatar(id: string, elegido: string | null): void {
    const entrada = this.entradas.porId(id);
    if (entrada) entrada.participante.avatar = elegido ?? entrada.avatarPorDefecto;
  }

  /** Quita o pone el sonido de un participante (si oye a los demás). */
  cambiarSonido(id: string, sinSonido: boolean): void {
    const participante = this.entradas.participante(id);
    if (participante) participante.sinSonido = sinSonido;
  }

  /** Al terminar una partida: si con las que lleva ahora sigue siendo novato (ver SALA_PARTIDAS_NOVATO). */
  cambiarPartidasJugadas(userId: string, partidas: number): void {
    for (const { participante } of this.entradas.todas()) {
      const { persona } = participante;
      if (persona.tipo === 'usuario' && persona.usuarioId === userId) persona.novato = esNovato(partidas);
    }
  }
}
