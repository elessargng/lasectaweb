export const SALA_PRINCIPAL = 'principal';

/**
 * Los nombres, en el servidor de vídeo, de las salas de una sala de juego: la de la
 * plaza y una por conversación privada. Llevan el nombre de la sala de juego, para
 * no mezclarse con las de otra.
 */
export class SalasDeVideo {
  constructor(private readonly sala: string) {}

  get plaza(): string {
    return `la-secta-mesa-${this.sala}`;
  }

  deConversacion(id: string): string {
    return `la-secta-conversacion-${this.sala}-${id}`;
  }
}
