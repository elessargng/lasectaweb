import { useEffect, useState } from 'react';
import { API_BOTC, parseApiResponse } from '../../utils/api';
import { pedirCatalogo } from './deSerie';
import type { CatalogoSkins, Skin } from './tipos';

/** Qué skin se ve y por qué. */
export interface SkinesDeLaSala {
  /** La que se ve (o null: el aspecto de siempre). */
  activa: Skin | null;
  /** La que ha puesto el narrador (manda sobre todo), si la hay y ya ha llegado. */
  deLaSala: Skin | null;
  /** La de temporada que toca hoy (con ella se crean las salas), si hay. */
  temporada: Skin | null;
  /** Las publicadas, para que el narrador elija. */
  catalogo: CatalogoSkins['skins'];
}

const pedir = async <T,>(ruta: string): Promise<T> => parseApiResponse<T>(await fetch(`${API_BOTC}${ruta}`));

/**
 * Qué skin se ve en la sala: la de la sala (`idSala`: la de temporada con la que se
 * creó, o la que haya puesto el narrador); sin ella, la de por defecto. El catálogo se
 * pide al entrar; la de la sala, cada vez que cambia. Si algo falla, la sala se ve
 * como siempre (no es imprescindible).
 */
export function useSkins(idSala: string | null): SkinesDeLaSala {
  const [catalogo, setCatalogo] = useState<Omit<CatalogoSkins, 'deSerie'>>({ skins: [], temporada: null });
  const [deLaSala, setDeLaSala] = useState<Skin | null>(null);

  useEffect(() => {
    let vivo = true;
    pedirCatalogo()
      .then((c) => vivo && setCatalogo(c))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (idSala === null) return;
    let vivo = true;
    pedir<Skin>(`/skins/${idSala}`)
      .then((s) => vivo && setDeLaSala(s))
      .catch(() => vivo && setDeLaSala(null));
    return () => {
      vivo = false;
    };
  }, [idSala]);

  // La del narrador solo vale si es la que está puesta ahora (al quitarla, deja de verse)
  const sala = idSala !== null && deLaSala?.id === idSala ? deLaSala : null;
  return {
    activa: sala,
    deLaSala: sala,
    temporada: catalogo.temporada,
    catalogo: catalogo.skins,
  };
}
