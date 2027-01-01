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

/** Una capa del efecto propio: su imagen y si gira (y a cuántas vueltas por minuto). */
export interface CapaPropia {
  imagen: string;
  giro: 'no' | 'horario' | 'antihorario';
  vueltas?: number;
}

/** El efecto propio: sus capas (una encima de otra), cómo se mueve, su tamaño (px), su velocidad (px/s) y si brilla. */
export interface EfectoPropio {
  capas: CapaPropia[];
  movimiento: 'aparecer' | 'caer' | 'subir' | 'derecha' | 'izquierda';
  tamano: [number, number];
  velocidad: number;
  brillo?: boolean;
}

export interface EfectoSkin {
  /** Uno de los de serie (EFECTOS) o «propio», con sus ajustes en `propio`. */
  efecto: string;
  intensidad: number;
  colores?: string[];
  cuando: 'siempre' | 'dia' | 'noche';
  propio?: EfectoPropio;
}

export interface DefinicionSkin {
  descripcion?: string;
  temporada?: { desde: string; hasta: string };
  paleta?: Partial<Record<ColorSkin, string>>;
  fuentes?: { titulos?: string; rotulos?: string };
  fondo?: { url: string; tipo: 'imagen' | 'video'; poster?: string; velo?: number };
  efectos?: EfectoSkin[];
  /** Quita el cielo estrellado de la noche (el de la sala), para que se vean sus efectos. */
  sinCielo?: boolean;
  resplandor?: { color: string; intensidad: number; latido: boolean };
  ficha?: { anverso?: string; anversoViajero?: string; reverso?: string; reversoMuerta?: string; marco?: string; sudario?: string };
  camara?: { marco?: string; corte?: number; grosor?: number; borde?: string; aro?: string };
  plaza?: {
    silla?: string;
    sillas?: Record<string, string>;
    halo?: string;
    ciudad?: Record<string, string>;
    /** Lo que oye el lector de pantalla al anochecer y al amanecer, si la ciudad de la skin es otra. */
    audiodescripcion?: { anochecer?: string; amanecer?: string };
  };
  /** Las velas del voto: el color de la cera y el de la llama. */
  vela?: { cera?: string; llama?: string };
  /** La mano levantada que ven todos (una de ESTILOS_MANO); sin ella, cada uno la suya. */
  mano?: string;
  /** Una mano propia: su imagen por gesto (palma, tijera…); los que falten, de la que elija cada uno. */
  manos?: Record<string, string>;
  /** El ambiente: el de siempre y, si los hay, el de día y el de noche (en su fase, sustituyen al de siempre). */
  sonidos?: { ambiente?: string; ambienteDia?: string; ambienteNoche?: string; volumen?: number; gong?: string; voto?: string; sinVoto?: string; cuentaAtras?: string };
  /** Las ventanas: el reparto de la partida y el panel lateral con el chat (ver ventanas.ts). */
  ventanas?: VentanasSkin;
}

/** Un título de ventana: tamaño (px), color, sombra dura, giro (grados) y si va en mayúsculas. */
export interface TextoVentana {
  tamano?: number;
  color?: string;
  sombra?: string;
  giro?: number;
  mayusculas?: boolean;
}
/** Una pegatina: un rótulo sobre su color, algo girado. */
export interface PegatinaVentana {
  fondo?: string;
  texto?: string;
  giro?: number;
}
export interface BurbujaVentana {
  fondo?: string;
  texto?: string;
  borde?: string;
  radio?: number;
  tamano?: number;
}
/** Los tipos del reparto, como los nombra la skin. */
export const TIPOS_REPARTO_SKIN = ['aldeanos', 'forasteros', 'esbirros', 'demonios'] as const;
export type TipoRepartoSkin = (typeof TIPOS_REPARTO_SKIN)[number];
/** Las pestañas del panel lateral y el botón «Panel», con icono propio. */
export const ICONOS_PANEL_SKIN = ['mensajes', 'conversaciones', 'npcs', 'faroles', 'skin', 'panel'] as const;

/** Lo que cambia una skin en el reparto de la partida, el panel lateral y la cartela del guion (todo opcional). */
export interface VentanasSkin {
  fuentes?: { titulos?: string; texto?: string };
  marco?: { fondo?: string; imagen?: string; trama?: string; borde?: string; grosor?: number; radio?: number; sombra?: string; filo?: string };
  reparto?: {
    forma?: 'arco' | 'tarjeta';
    titulo?: TextoVentana;
    vivos?: PegatinaVentana;
    numero?: { tamano?: number; color?: string };
    tipos?: Partial<Record<TipoRepartoSkin, { color?: string; hondo?: string; tinta?: string; icono?: string }>>;
  };
  panel?: {
    barra?: { fondo?: string; activa?: string; textoActiva?: string; texto?: string };
    iconos?: Partial<Record<(typeof ICONOS_PANEL_SKIN)[number], string>>;
    contador?: PegatinaVentana;
  };
  /** La cartela del título del guion, en la cabecera (ver CartelaVentanaDto en el servidor). */
  cartela?: {
    fondo?: string;
    trama?: string;
    borde?: string;
    grosor?: number;
    sombra?: string;
    giro?: number;
    titulo?: TextoVentana;
    /** La versión del guion (lo que acaba su nombre: «Alpha08d»), como pegatina. */
    version?: PegatinaVentana;
    autor?: { color?: string; giro?: number };
  };
  chat?: {
    titulo?: TextoVentana;
    canal?: PegatinaVentana;
    vacio?: { icono?: string; estallido?: string; tamano?: number };
    burbuja?: BurbujaVentana;
    propia?: BurbujaVentana;
    entrada?: { fondo?: string; borde?: string; enviar?: string; iconoEnviar?: string };
  };
}

export interface Skin {
  /** El nombre de su carpeta. */
  id: string;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  definicion: DefinicionSkin;
}

/** Las publicadas (para elegir) y la de temporada que toca hoy. */
export interface CatalogoSkins {
  skins: { id: string; nombre: string; descripcion?: string }[];
  temporada: Skin | null;
  /** La de serie: lo que se ve donde una skin no cambia nada (ver deSerie.ts). */
  deSerie: DefinicionSkin;
}

/**
 * Una skin para el gestor: lo suyo y lo que hereda, por separado, de quién sale cada
 * valor heredado (clave con puntos, como «plaza.ciudad.sol» → id de la skin) y si se
 * puede cambiar (las del repositorio no: se clonan o se versionan).
 */
export interface SkinGestion {
  id: string;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  origen: 'repo' | 'local';
  editable: boolean;
  hereda: string | null;
  hijas: string[];
  propia: DefinicionSkin;
  heredada: DefinicionSkin;
  procedencia: Record<string, string>;
  error?: string;
}
