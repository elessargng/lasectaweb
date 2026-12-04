/** Los tipos de personaje por los que se puede preguntar. */
export const TIPOS_PREGUNTABLES = ['townsfolk', 'outsider', 'minion', 'demon'] as const;

export type TipoPreguntable = (typeof TIPOS_PREGUNTABLES)[number];
