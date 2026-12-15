/** Dónde está la API pública de Villacuervos y la key para lo que la pide (publicar partidas). */
export interface ConfigVillacuervos {
  url: string;
  /** VILLACUERVOS_API_TOKEN; vacía si no está configurada (entonces no se puede publicar). */
  token: string;
}

/** La configuración de Villacuervos, del entorno. */
export function leerConfigVillacuervos(): ConfigVillacuervos {
  return { url: 'https://villacuervos.es/api/public', token: process.env.VILLACUERVOS_API_TOKEN || '' };
}
