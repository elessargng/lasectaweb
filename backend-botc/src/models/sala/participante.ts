import { randomUUID } from 'crypto';
import { SALA_PARTIDAS_NOVATO, type FormaMano, type Persona, type Rol } from './persona';

/** Margen para volver tras una desconexión (recarga, red caída) sin perder el papel. */
export const SALA_GRACIA_MS = 20_000;

export const SALA_NOMBRE_MAX = 24;

/** Quita espacios de sobra y recorta; cadena vacía si no queda nombre. */
export function limpiarNombreSala(valor: unknown): string {
  if (typeof valor !== 'string') return '';
  return valor.replace(/\s+/g, ' ').trim().slice(0, SALA_NOMBRE_MAX);
}

/**
 * Avatares que cualquiera puede elegir para la sala, además del de su cuenta.
 * Son los predefinidos de la web (client/public); el cliente tiene la misma lista.
 */
export const SALA_AVATARES = [
  '/logo-2.png',
  '/avatar.png',
  '/avatars/wizard.png',
  '/avatars/sorceress.png',
  '/avatars/rogue.png',
  '/avatars/noble.png',
];

/** El que llevan los invitados mientras no elijan otro: el logo de La Secta. */
export const SALA_AVATAR_INVITADO = '/logo-2.png';

/** Con menos de SALA_PARTIDAS_NOVATO partidas (si no se sabe cuántas, no). */
export const esNovato = (partidas: number | null): boolean => partidas !== null && partidas < SALA_PARTIDAS_NOVATO;

/**
 * Un participante, como lo lleva la sala. Su acceso al grimorio no está aquí: es
 * de la partida (ver AccesoGrimorio).
 */
export interface Participante {
  /** Identificador dentro de la sala (no es el id de usuario de la web). */
  id: string;
  nombre: string;
  persona: Persona;
  /** Ruta del avatar que lleva (el de su cuenta, el elegido para la sala o el logo), o null. */
  avatar: string | null;
  rol: Rol;
  /** false mientras se espera a que vuelva tras perder la conexión. */
  conectado: boolean;
  /** Jugador con la mano levantada. Al dejar de ser jugador, vuelve a false. */
  manoLevantada: boolean;
  /** Con la mano levantada, levanta las dos (la Banshee): su voto cuenta doble. Siempre false con la mano bajada. */
  dosManos: boolean;
  /** La forma de su mano al levantarla; se conserva aunque la baje. */
  formaMano: FormaMano;
  /** Cómo se ve su mano (su «skin», ver SALA_ESTILOS_MANO): la elige cada uno. */
  estiloMano: string;
  /** Ha quitado el sonido: no oye a los demás. */
  sinSonido: boolean;
}

/** La mano, bajada. */
export const MANO_BAJADA = { manoLevantada: false, dosManos: false };

/** Uno que entra en la sala: conectado, con la mano bajada y con sonido. */
export const participanteNuevo = (datos: Pick<Participante, 'nombre' | 'persona' | 'avatar' | 'rol'>): Participante => ({
  id: randomUUID(),
  ...datos,
  conectado: true,
  ...MANO_BAJADA,
  formaMano: 'palma',
  estiloMano: 'defecto',
  sinSonido: false,
});

/** Lo que la sala lleva de cada uno que está en ella, además de lo que ven los demás (el participante). */
export interface Entrada {
  participante: Participante;
  nombreBase: string;
  avatarPorDefecto: string | null;
  /** Conexión activa, o null mientras se espera a que vuelva. */
  socketId: string | null;
  expulsion: NodeJS.Timeout | null;
  /** Por lo que se le reconoce si sale y vuelve a entrar (ver Participantes.recuerdoDe). */
  recuerdo: string;
}

/** Un narrador virtual no tiene conexión, pero está siempre (no se desconecta). */
export const esVirtual = (e: Entrada): boolean => e.participante.persona.tipo === 'virtual';
