/**
 * Las skins de la sala, como las manda Clocktower online (dto/skins). Todo es
 * opcional: lo que una skin no dice se queda como siempre. Los recursos son rutas
 * de /uploads/skins (urlDelServidor les pone el servidor).
 */

/** Los colores de la paleta que puede cambiar una skin (ver paleta.ts: a qué variable va cada uno). */
export type ColorSkin =
  | 'fondo'
  | 'superficie'
  | 'superficieAlta'
  | 'superficieMaxima'
  | 'texto'
  | 'textoTenue'
  | 'borde'
  | 'acento'
  | 'acentoClaro'
  | 'acentoOscuro'
  | 'contenedor'
  | 'grimorio'
  | 'grimorioClaro'
  | 'grimorioHondo'
  | 'peligro'
  | 'peligroClaro'
  | 'peligroHondo'
  | 'peligroPalido'
  | 'bueno'
  | 'buenoClaro';

export interface EfectoSkin {
  efecto: string;
  intensidad: number;
  colores?: string[];
  cuando: 'siempre' | 'dia' | 'noche';
}

export interface DefinicionSkin {
  descripcion?: string;
  temporada?: { desde: string; hasta: string };
  paleta?: Partial<Record<ColorSkin, string>>;
  fuentes?: { titulos?: string; rotulos?: string };
  fondo?: { url: string; tipo: 'imagen' | 'video'; poster?: string; velo?: number };
  efectos?: EfectoSkin[];
  resplandor?: { color: string; intensidad: number; latido: boolean };
  ficha?: { anverso?: string; reverso?: string; reversoMuerta?: string; marco?: string; sudario?: string };
  camara?: { marco?: string; corte?: number; grosor?: number; borde?: string; aro?: string };
  plaza?: { silla?: string; sillas?: Record<string, string>; halo?: string; ciudad?: Record<string, string> };
  /** Las velas del voto: el color de la cera y el de la llama. */
  vela?: { cera?: string; llama?: string };
  /** La mano levantada que ven todos (una de ESTILOS_MANO); sin ella, cada uno la suya. */
  mano?: string;
  /** Una mano propia: su imagen por gesto (palma, tijera…); los que falten, de la que elija cada uno. */
  manos?: Record<string, string>;
  /** El ambiente: el de siempre y, si los hay, el de día y el de noche (en su fase, sustituyen al de siempre). */
  sonidos?: { ambiente?: string; ambienteDia?: string; ambienteNoche?: string; volumen?: number; gong?: string; voto?: string; sinVoto?: string; cuentaAtras?: string };
}

export interface Skin {
  id: number;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  definicion: DefinicionSkin;
}

/** Las publicadas (para elegir) y la de temporada que toca hoy. */
export interface CatalogoSkins {
  skins: { id: number; nombre: string; descripcion?: string }[];
  temporada: Skin | null;
}
