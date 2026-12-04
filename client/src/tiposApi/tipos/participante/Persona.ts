import type { IdNarradorVirtual } from '../narradorVirtual/IdNarradorVirtual';

/** Quién es: un usuario de la web, un invitado o un narrador virtual. */
export type Persona =
  | {
      tipo: 'usuario';
      /** Su id de usuario de la web. */
      usuarioId: string;
      /** Ha jugado pocas partidas (lleva el pulpito junto al nombre). */
      novato: boolean;
    }
  | { tipo: 'invitado' }
  | { tipo: 'virtual'; narrador: IdNarradorVirtual };
