import { API_BOTC, parseApiResponse } from '../utils/api';

/** Lo que se ve de una sala en la lista de salas. */
export interface SalaResumen {
  /** El nombre de la sala: con él se entra (/botc/nombre). */
  nombre: string;
  /** Cuántos jugadores hay sentados, y cuántos asientos tiene la plaza. */
  jugadores: number;
  asientos: number;
  fase: { momento: 'preparacion' | 'noche' | 'dia'; numero: number };
  /** El nombre del guion cargado, o null si aún no hay. */
  guion: string | null;
}

/** La lista de salas (Clocktower online sin sala elegida). */
export const RUTA_SALAS = '/botc.html';

/** El enlace de una sala. */
export const rutaDeSala = (nombre: string) => `/botc/${nombre}`;

/** La sala del enlace con el que se ha abierto la página (/botc/nombre), o null si es la lista de salas. */
export function salaDeLaRuta(pathname: string = window.location.pathname): string | null {
  return /^\/botc\/([a-z0-9-]+)\/?$/.exec(pathname)?.[1] ?? null;
}

/** Cuánto puede medir el nombre de una sala (como en el servidor). */
export const NOMBRE_SALA = { min: 3, max: 30 };

/**
 * Por qué ese nombre no vale para una sala, o '' si vale. El servidor lo comprueba
 * otra vez (y si ya existe o no caben más): esto es para decirlo sin esperar.
 */
export function motivoNombreInvalido(nombre: string): string {
  if (!nombre) return 'Escribe un nombre para la sala.';
  if (nombre.length < NOMBRE_SALA.min) return `El nombre tiene que tener al menos ${NOMBRE_SALA.min} caracteres.`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nombre)) return 'Solo valen minúsculas sin tilde, números y guiones (sin espacios).';
  return '';
}

/** Por dónde va la partida de una sala, en palabras. */
export function textoDeFase({ momento, numero }: SalaResumen['fase']): string {
  if (momento === 'preparacion') return 'En preparación';
  return momento === 'noche' ? `Noche ${numero}` : `Día ${numero}`;
}

/** Las salas abiertas. */
export async function listarSalas(): Promise<SalaResumen[]> {
  return parseApiResponse<SalaResumen[]>(await fetch(`${API_BOTC}/salas`));
}

/** Crea una sala (hace falta sesión). Si no se puede, rechaza con el motivo. */
export async function crearSala(nombre: string, token: string): Promise<SalaResumen> {
  const respuesta = await fetch(`${API_BOTC}/salas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ nombre }),
  });
  return parseApiResponse<SalaResumen>(respuesta);
}
