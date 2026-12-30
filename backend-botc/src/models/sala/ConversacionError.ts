/** Algo que no se puede hacer en una conversación (el mensaje es para quien lo intenta). */
export class ConversacionError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ConversacionError';
  }
}
