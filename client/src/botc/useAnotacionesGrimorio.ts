import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { ContenidoFicha } from './fichas';
import type { Recordatorio } from './tipos/sala';

const CLAVE = 'sala:anotaciones';

function leer<T>(clave: string, vacio: T): T {
  try {
    const guardado = sessionStorage.getItem(clave);
    return guardado ? (JSON.parse(guardado) as T) : vacio;
  } catch {
    return vacio;
  }
}

function guardar(clave: string, valor: unknown): void {
  try {
    sessionStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacén (modo privado, lleno): las anotaciones siguen en memoria
  }
}

/** Un estado que se recuerda en esta pestaña (sessionStorage): sobrevive a recargarla. */
function useRecordado<T>(clave: string, vacio: T): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState<T>(() => leer(clave, vacio));
  useEffect(() => guardar(clave, valor), [clave, valor]);
  return [valor, setValor];
}

/**
 * El grimorio propio del jugador en una sala: los personajes, recordatorios y notas
 * que anota en las fichas. Solo en esta pestaña del navegador, pero se conservan al
 * recargarla.
 */
export function useAnotacionesGrimorio(sala: string) {
  const [fichas, setFichas] = useRecordado<Record<string, ContenidoFicha>>(`${CLAVE}:${sala}:fichas`, {});
  const [recordatorios, setRecordatorios] = useRecordado<Record<string, Recordatorio[]>>(`${CLAVE}:${sala}:recordatorios`, {});
  const [escritas, setEscritas] = useRecordado<Record<string, string>>(`${CLAVE}:${sala}:notas`, {});
  const borrar = useCallback(() => {
    setFichas({});
    setRecordatorios({});
    setEscritas({});
  }, [setFichas, setRecordatorios, setEscritas]);
  return { fichas, setFichas, recordatorios, setRecordatorios, escritas, setEscritas, borrar };
}

/**
 * Al llegar la sala (tras recargar): si lo guardado es de otra partida (`partida`
 * cambia al limpiar el grimorio) o el grimorio ya está revelado, se borra.
 */
export function useAnotacionesDeEstaPartida(sala: string, partida: string | null, revelado: boolean, borrar: () => void): void {
  useEffect(() => {
    if (partida === null) return;
    const clave = `${CLAVE}:${sala}:partida`;
    const anterior = leer<string | null>(clave, null);
    if (revelado || (anterior !== null && anterior !== partida)) borrar();
    guardar(clave, partida);
  }, [sala, partida, revelado, borrar]);
}
