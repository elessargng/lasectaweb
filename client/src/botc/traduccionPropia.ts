import { useSyncExternalStore } from 'react';
import { API_BOTC } from '../utils/api';
import { BASES_TRADUCCION, BASE_DEFECTO, ORIGINAL } from '../utils/idiomasPersonajes';
import type { TraduccionPersonaje } from './guiones';

/**
 * La traducción propia: un JSON con los textos de los personajes que cada uno sube en
 * Preferencias > Usuario y que solo ve él (se guarda en este navegador). Lo que no
 * traiga se ve en su base: Bumblebee, el inglés oficial o una versión de La Secta.
 *
 * El archivo:
 *   { "nombre": "Mi traducción", "idioma": "es", "base": "bumble3ee",
 *     "personajes": [{ "id": "fanggu", "nombre": "…", "habilidad": "…", "recordatorios": ["…"],
 *                      "recordatoriosGlobales": ["…"], "primeraNoche": "…", "otrasNoches": "…" }] }
 * También vale una lista suelta de personajes y las claves en inglés de los guiones
 * (name, ability, reminders, remindersGlobal, firstNightReminder, otherNightReminder).
 */
export interface TraduccionPropia {
  nombre: string;
  /** Código del idioma de sus textos, para `lang`. */
  codigo: string;
  /** El idioma (del servidor) en que se ve lo que no traiga. */
  base: string;
  personajes: TraduccionPersonaje[];
}

const CLAVE = 'sala:traduccion-propia';
/** Lo más que se admite: un archivo de 1 MB, y de cada texto 2000 caracteres. */
export const MAX_ARCHIVO = 1024 * 1024;
const MAX_TEXTO = 2000;
const MAX_PERSONAJES = 1000;

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => !!v && typeof v === 'object' && !Array.isArray(v);
/** El id como en el catálogo: minúsculas y sin separadores («Fang Gu» y «fang_gu» son «fanggu»). */
const idPersonaje = (v: unknown) => (typeof v === 'string' ? v.toLowerCase().replace(/[^a-z0-9]/g, '') : '');
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, MAX_TEXTO) : null);
/** Los recordatorios, en una lista o ya separados por comas (como los guarda el catálogo). */
const lista = (v: unknown): string | null => texto(Array.isArray(v) ? v.filter((r) => typeof r === 'string' && r.trim()).join(', ') : v);
const primero = (o: Objeto, claves: string[]) => claves.map((c) => o[c]).find((v) => v !== undefined && v !== null);

function personajeDe(o: Objeto, idSiFalta = ''): TraduccionPersonaje | null {
  const personajeId = idPersonaje(primero(o, ['id', 'personaje', 'role'])) || idPersonaje(idSiFalta);
  const t: TraduccionPersonaje = {
    personajeId,
    nombre: texto(primero(o, ['nombre', 'name'])),
    habilidad: texto(primero(o, ['habilidad', 'ability'])),
    recordatorios: lista(primero(o, ['recordatorios', 'reminders'])),
    recordatoriosGlobales: lista(primero(o, ['recordatoriosGlobales', 'remindersGlobal', 'global_reminders'])),
    recordatorioPrimeraNoche: texto(primero(o, ['primeraNoche', 'firstNightReminder', 'first_night'])),
    recordatorioOtrasNoches: texto(primero(o, ['otrasNoches', 'otherNightReminder', 'other_nights'])),
  };
  const algo = Object.entries(t).some(([clave, valor]) => clave !== 'personajeId' && valor !== null);
  return personajeId && personajeId !== 'meta' && algo ? t : null;
}

/** Los personajes del archivo: una lista, o un objeto con el id de cada uno por clave. */
function personajesDe(v: unknown): TraduccionPersonaje[] {
  const entradas: [string, unknown][] = Array.isArray(v) ? v.map((p) => ['', p]) : esObjeto(v) ? Object.entries(v) : [];
  const leidos = entradas.slice(0, MAX_PERSONAJES).flatMap(([id, p]) => (esObjeto(p) ? [personajeDe(p, id)] : []));
  // Uno repetido se queda con el último
  return [...new Map(leidos.filter((p): p is TraduccionPersonaje => p !== null).map((p) => [p.personajeId, p])).values()];
}

/**
 * Una traducción propia a partir de lo que traiga un JSON; lo que no valga se
 * ignora. Lanza un error (con el mensaje para quien la sube) si no trae ningún texto.
 */
export function leerTraduccionPropia(datos: unknown, nombreSiFalta = 'Mi traducción'): TraduccionPropia {
  const raiz: Objeto = esObjeto(datos) ? datos : {};
  const personajes = personajesDe(Array.isArray(datos) ? datos : (raiz.personajes ?? raiz.roles ?? raiz.characters));
  if (personajes.length === 0) throw new Error('El archivo no trae ningún personaje con textos: revisa su formato (puedes partir de la plantilla).');
  const codigo = typeof raiz.idioma === 'string' && /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(raiz.idioma) ? raiz.idioma : 'es';
  const base = BASES_TRADUCCION.some((b) => b.id === raiz.base) ? (raiz.base as string) : BASE_DEFECTO;
  return { nombre: (texto(raiz.nombre ?? raiz.name) ?? nombreSiFalta).slice(0, 60), codigo, base, personajes };
}

const enLista = (t: string | null) => (t ? t.split(',').map((r) => r.trim()).filter(Boolean) : undefined);

/** El archivo de una traducción (el mismo formato que se sube), sin lo que no traduce. */
export function archivoDe(t: TraduccionPropia): Objeto {
  return {
    nombre: t.nombre,
    idioma: t.codigo,
    base: t.base,
    personajes: t.personajes.map((p) => ({
      id: p.personajeId,
      nombre: p.nombre ?? undefined,
      habilidad: p.habilidad ?? undefined,
      recordatorios: enLista(p.recordatorios),
      recordatoriosGlobales: enLista(p.recordatoriosGlobales),
      primeraNoche: p.recordatorioPrimeraNoche ?? undefined,
      otrasNoches: p.recordatorioOtrasNoches ?? undefined,
    })),
  };
}

let actual: TraduccionPropia | null | undefined;
const oyentes = new Set<() => void>();

function guardada(): TraduccionPropia | null {
  if (actual !== undefined) return actual;
  try {
    const json = localStorage.getItem(CLAVE);
    actual = json ? leerTraduccionPropia(JSON.parse(json)) : null;
  } catch {
    actual = null; // sin almacenamiento, o lo guardado ya no vale
  }
  return actual;
}

/** La guarda en este navegador (null la quita) y avisa a quien la esté usando. */
export function guardarTraduccionPropia(t: TraduccionPropia | null): void {
  actual = t;
  try {
    if (t) localStorage.setItem(CLAVE, JSON.stringify(archivoDe(t)));
    else localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento (o lleno): vale mientras dure la página
  }
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void): () => void {
  oyentes.add(avisar);
  return () => void oyentes.delete(avisar);
}

/** La traducción propia de este navegador, o null si no hay. */
export const traduccionPropiaGuardada = guardada;
export const useTraduccionPropia = (): TraduccionPropia | null => useSyncExternalStore(suscribir, guardada, () => null);

interface DelCatalogo {
  id: string;
  nombre: string;
  habilidad: string;
  recordatorios: string | null;
  recordatoriosGlobales: string | null;
  primeraNoche: { recordatorio: string | null };
  otrasNoches: { recordatorio: string | null };
}

const pedir = async <T,>(ruta: string): Promise<T> => {
  const r = await fetch(`${API_BOTC}${ruta}`);
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<T>;
};

/**
 * Una plantilla para traducir: todos los personajes del catálogo con los textos de
 * esa base (lo que la base no traduzca, en el original), en el formato que se sube.
 */
export async function plantillaDe(base: string): Promise<Objeto> {
  const catalogo = await pedir<DelCatalogo[]>('/personajes');
  const { idioma, traducciones } =
    base === ORIGINAL
      ? { idioma: { codigo: 'en' }, traducciones: [] }
      : await pedir<{ idioma: { codigo: string }; traducciones: TraduccionPersonaje[] }>(`/idiomas/${encodeURIComponent(base)}/traducciones`);
  const porId = new Map(traducciones.map((t) => [t.personajeId, t]));
  const personajes = catalogo.map((p): TraduccionPersonaje => {
    const t = porId.get(p.id);
    return {
      personajeId: p.id,
      nombre: t?.nombre ?? p.nombre,
      habilidad: t?.habilidad ?? p.habilidad,
      recordatorios: t?.recordatorios ?? p.recordatorios,
      recordatoriosGlobales: t?.recordatoriosGlobales ?? p.recordatoriosGlobales,
      recordatorioPrimeraNoche: t?.recordatorioPrimeraNoche ?? p.primeraNoche.recordatorio,
      recordatorioOtrasNoches: t?.recordatorioOtrasNoches ?? p.otrasNoches.recordatorio,
    };
  });
  return archivoDe({ nombre: 'Mi traducción', codigo: idioma.codigo, base, personajes });
}
