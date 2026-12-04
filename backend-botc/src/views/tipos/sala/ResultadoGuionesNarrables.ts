import type { GuionNarrable } from '../../interfaces/GuionNarrable';

/** Los guiones que puede llevar el narrador virtual, con cuántos jugadores (ver GuionNarrable). */
export type ResultadoGuionesNarrables = { ok: true; valor: GuionNarrable[] } | { ok: false; error: string };
