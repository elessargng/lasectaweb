import type { GuionNarrable } from '../../models/narradorVirtual/narradores';

/** Los guiones que puede llevar el narrador virtual, con cuántos jugadores (ver GuionNarrable). */
export type ResultadoGuionesNarrablesDto = { ok: true; valor: GuionNarrable[] } | { ok: false; error: string };
