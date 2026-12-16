import type { Server } from 'socket.io';
import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import type { MensajeChatDto } from '../../dto/chat/MensajeChatDto';
import type { SusurroDto } from '../../dto/chat/SusurroDto';
import type { SalaDto } from '../../dto/sala/SalaDto';
import type { DifusorSala, MotivoExpulsion } from '../../services/sala/puertos';

/**
 * Lo que pasa en una sala, por socket.io: a cada conexión, lo que le manda la sala
 * (ya montado). Lo que es para todos va a los de esa sala (están en el grupo de
 * socket.io que lleva su nombre), no a los de las demás.
 */
export class DifusorSocketIo implements DifusorSala {
  constructor(
    private readonly io: Server,
    private readonly sala: string,
  ) {}

  estado(estados: { conexion: string; estado: SalaDto }[]): void {
    for (const { conexion, estado } of estados) this.io.to(conexion).emit('sala:estado', estado);
  }

  guion(guion: GuionResueltoDto | null, conexion?: string): void {
    this.io.to(conexion ?? this.sala).emit('sala:guion', guion);
  }

  historial(conexion: string, mensajes: MensajeChatDto[]): void {
    this.io.to(conexion).emit('chat:historial', mensajes);
  }

  voz(texto: string): void {
    this.io.to(this.sala).emit('sala:voz', { texto });
  }

  mensaje(mensaje: MensajeChatDto, conexiones: string[]): void {
    for (const conexion of conexiones) this.io.to(conexion).emit('chat:mensaje', mensaje);
  }

  susurro(susurro: SusurroDto): void {
    this.io.to(this.sala).emit('sala:susurro', susurro);
  }

  /** El aviso llega antes que el cierre, y el cliente no intenta reconectar. */
  expulsar(conexion: string, motivo: MotivoExpulsion): void {
    this.io.to(conexion).emit('sala:expulsado', { motivo });
    this.io.sockets.sockets.get(conexion)?.disconnect(true);
  }

  sigueAbierta(conexion: string): boolean {
    return this.io.sockets.sockets.has(conexion);
  }
}
