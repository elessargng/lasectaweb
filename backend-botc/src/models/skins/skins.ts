import type { FormatoArchivo, ReglaArchivo } from '@lasecta/backend-comun/models/archivos';
import type { DatosSkinDto } from '../../dto/skins/DatosSkinDto';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { EfectoPropioDto } from '../../dto/skins/EfectoPropioDto';
import type { SkinDto } from '../../dto/skins/SkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';

/**
 * Las reglas de las skins de la sala de juego: qué puede cambiar cada una (y con qué
 * valores), qué partes son archivos, cuál toca por temporada y cómo hereda una de otra.
 */

/** La skin de serie: el aspecto de siempre de la sala. Todas heredan de ella; no se cambia. */
export const SKIN_DE_SERIE = 'default';
/** Cuántas skins puede haber en una cadena de herencia (contando la de serie). */
const MAX_HERENCIA = 6;

/** Los colores de la paleta de la sala que puede cambiar una skin (el cliente sabe a qué variable va cada uno). */
export const COLORES_SKIN = [
  'fondo',
  'superficie',
  'superficieAlta',
  'superficieMaxima',
  'texto',
  'textoTenue',
  'borde',
  'acento',
  'acentoClaro',
  'acentoOscuro',
  'contenedor',
  'grimorio',
  'grimorioClaro',
  'grimorioHondo',
  'peligro',
  'peligroClaro',
  'peligroHondo',
  'peligroPalido',
  'bueno',
  'buenoClaro',
] as const;

/**
 * El efecto propio: las imágenes (mejor con transparencia) que sube quien monta la skin,
 * en capas una encima de otra (cada una gira o no, hacia un lado o al otro), y cómo se
 * mueven. Va como efecto «propio», con sus ajustes.
 */
export const EFECTO_PROPIO = 'propio';
export const MOVIMIENTOS_PROPIO = ['aparecer', 'caer', 'subir', 'derecha', 'izquierda'] as const;
export const GIROS_PROPIO = ['no', 'horario', 'antihorario'] as const;
const MAX_CAPAS_PROPIO = 4;

/** Los efectos (ajustes del motor de partículas del cliente) que puede llevar una skin. */
export const EFECTOS_SKIN = [
  'nieve',
  'lluvia',
  'tormenta',
  'niebla',
  'ascuas',
  'luciernagas',
  'hojas',
  'petalos',
  'ceniza',
  'polvoDorado',
  'murcielagos',
  'polvoDoom',
  'humoOscuro',
  'runas',
  'coposFractales',
  'chispazos',
] as const;

/** Las sillas de los asientos libres que puede poner una skin (las de la sala: client/src/botc/marcas.ts). */
export const SILLAS_SKIN = ['comedor', 'clasica', 'tronos'] as const;

/** Las manos levantadas que puede imponer una skin (las de la sala: client/src/botc/marcas.ts, sin «al azar»). */
export const MANOS_SKIN = ['defecto', 'laton', 'cinco', 'guante', 'esqueleto', 'guantelete'] as const;
/** Los gestos de una mano propia de la skin (los de la sala: client/src/botc/formasMano.ts), una imagen cada uno. */
export const FORMAS_MANO_SKIN = ['palma', 'tijera', 'puno', 'peineta', 'paz', 'cuernos', 'lagarto', 'spock', 'senalar'] as const;

/** Los ángulos de la silla vacía (los de la izquierda; los de la derecha, en espejo): una imagen por ángulo. */
export const ANGULOS_SILLA = ['arriba', 'arriba-izquierda', 'izquierda', 'abajo-izquierda', 'abajo'] as const;

/** Las capas de la ciudad del centro de la plaza que se pueden cambiar (no se dibujan otras: solo se sustituyen). */
export const CAPAS_CIUDAD = [
  'cielo-dia',
  'cielo-ocaso',
  'cielo-noche',
  'ciudad-dia',
  'ciudad-noche',
  // Las luces de noche (encajan al píxel sobre la ciudad): la esfera del reloj, el farol y tres tandas de ventanas
  'luces-reloj',
  'luces-farol',
  'luces-v1',
  'luces-v2',
  'luces-v3',
  'sol',
  'luna',
  'nube-1',
  'nube-2',
  'nube-3',
  // Las aves: una tira de 4 fotogramas del aleteo, en fila (cuervos de noche, golondrinas de día)
  'cuervo',
  'golondrina',
] as const;

/** Las letras que ya tiene la sala (botc.html): una skin puede usarlas por su nombre, sin subirlas. */
export const FUENTES_SALA = ['Dum1', 'Cinzel', 'Crimson Text', 'Teutonic No1'] as const;

/** Cuánto pueden ocupar el nombre, la descripción y la definición entera. */
const MAX_NOMBRE = 60;
const MAX_DESCRIPCION = 300;
const MAX_DEFINICION = 16 * 1024;
const MAX_EFECTOS = 6;

const MB = 1024 * 1024;
/** Lo que se puede subir para una skin y cuánto puede ocupar cada formato. */
export const REGLA_RECURSO_SKIN: ReglaArchivo = {
  maximos: { jpg: 5 * MB, png: 5 * MB, webp: 5 * MB, gif: 8 * MB, mp4: 15 * MB, webm: 15 * MB, mp3: 8 * MB, ogg: 8 * MB, woff2: 2 * MB, ttf: 2 * MB, otf: 2 * MB },
  noValido: 'Ese archivo no vale: tiene que ser una imagen (JPG, PNG, WebP o GIF), un vídeo (MP4 o WebM), un sonido (MP3 u OGG) o una fuente (WOFF2, TTF u OTF).',
  demasiadoGrande: 'Ese archivo es demasiado grande (imágenes hasta 5 MB, GIF hasta 8, vídeos hasta 15, sonidos hasta 8 y fuentes hasta 2).',
};

/** Los formatos que admite cada clase de recurso. */
const IMAGEN: FormatoArchivo[] = ['webp', 'png', 'jpg', 'gif'];
const VIDEO: FormatoArchivo[] = ['mp4', 'webm'];
const AUDIO: FormatoArchivo[] = ['mp3', 'ogg'];
const FUENTE: FormatoArchivo[] = ['woff2', 'ttf', 'otf'];

/**
 * Una pieza de la skin que es un archivo: dónde va en la definición y el nombre (sin
 * extensión, relativo a la skin) que toma un archivo subido para ella.
 */
export interface Pieza {
  ruta: string[];
  nombre: string;
  formatos: FormatoArchivo[];
}

const pieza = (ruta: string[], nombre: string, formatos: FormatoArchivo[]): Pieza => ({ ruta, nombre, formatos });

/** Las piezas que son archivos (además de las capas del efecto propio, que van en una lista: ver nombreCapaPropia). */
export const PIEZAS: Pieza[] = [
  pieza(['fuentes', 'titulos'], 'fuentes/titulos', FUENTE),
  pieza(['fuentes', 'rotulos'], 'fuentes/rotulos', FUENTE),
  pieza(['fondo', 'url'], 'fondo', [...IMAGEN, ...VIDEO]),
  pieza(['fondo', 'poster'], 'fondo-poster', IMAGEN),
  pieza(['ficha', 'anverso'], 'ficha/anverso', IMAGEN),
  pieza(['ficha', 'reverso'], 'ficha/reverso', IMAGEN),
  pieza(['ficha', 'reversoMuerta'], 'ficha/reverso-muerta', IMAGEN),
  pieza(['ficha', 'marco'], 'ficha/marco', IMAGEN),
  pieza(['ficha', 'sudario'], 'ficha/sudario', IMAGEN),
  pieza(['camara', 'marco'], 'camara/marco', IMAGEN),
  ...ANGULOS_SILLA.map((a) => pieza(['plaza', 'sillas', a], `sillas/${a}`, IMAGEN)),
  ...CAPAS_CIUDAD.map((c) => pieza(['plaza', 'ciudad', c], `ciudad/${c}`, IMAGEN)),
  ...FORMAS_MANO_SKIN.map((g) => pieza(['manos', g], `manos/${g}`, IMAGEN)),
  pieza(['sonidos', 'ambiente'], 'sonidos/ambiente', AUDIO),
  pieza(['sonidos', 'ambienteDia'], 'sonidos/ambiente-dia', AUDIO),
  pieza(['sonidos', 'ambienteNoche'], 'sonidos/ambiente-noche', AUDIO),
  pieza(['sonidos', 'gong'], 'sonidos/gong', AUDIO),
  pieza(['sonidos', 'voto'], 'sonidos/voto', AUDIO),
  pieza(['sonidos', 'sinVoto'], 'sonidos/sin-voto', AUDIO),
  pieza(['sonidos', 'cuentaAtras'], 'sonidos/cuenta-atras', AUDIO),
];

/** El nombre que toma la imagen subida para una capa del efecto propio (efecto y capa, desde 1). */
export const nombreCapaPropia = (efecto: number, capa: number): string => `efectos/${efecto + 1}-${capa + 1}`;

/** Un archivo de la skin, relativo a su carpeta: carpetas y nombre en minúsculas, sin «..», con una extensión de esos formatos. */
export function esArchivoRelativo(v: unknown, formatos: FormatoArchivo[]): v is string {
  return typeof v === 'string' && new RegExp(`^(?:[a-z0-9_-]+/)*[a-z0-9_-]+(?:\\.[a-z0-9_-]+)*\\.(${formatos.join('|')})$`).test(v);
}

/** Cómo se comprueba un archivo de la definición (su nombre en la carpeta, o la ruta pública ya resuelta). */
type Archivo = (v: unknown, que: string, formatos: FormatoArchivo[]) => string;

/** Los archivos de una skin guardada: relativos a ella. */
const archivoRelativo: Archivo = (v, que, formatos) => {
  if (!esArchivoRelativo(v, formatos)) throw new NoVale(`${que}: tiene que ser un archivo de la carpeta de la skin (${formatos.join(', ')}).`);
  return v;
};

/** El nombre limpio (sin espacios de más), o por qué no vale. */
export function nombreDeSkin(valor: unknown): { nombre: string } | { error: string } {
  const nombre = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (!nombre) return { error: 'La skin necesita un nombre.' };
  if (nombre.length > MAX_NOMBRE) return { error: `El nombre de la skin puede tener como mucho ${MAX_NOMBRE} caracteres.` };
  return { nombre };
}

/** Un error de validación: se corta en el primero. */
class NoVale extends Error {}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function color(v: unknown, que: string): string {
  if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new NoVale(`${que}: tiene que ser un color como #1a2b3c.`);
  return v.toLowerCase();
}

function numero(v: unknown, que: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new NoVale(`${que}: tiene que ser un número entre ${min} y ${max}.`);
  return v;
}

/** Una fuente: una de las de la sala (por su nombre) o un archivo. */
function fuente(v: unknown, que: string, recurso: Archivo): string {
  return (FUENTES_SALA as readonly unknown[]).includes(v) ? (v as string) : recurso(v, que, FUENTE);
}

/** Copia solo lo que tiene valor (los opcionales que no vienen no se guardan). */
function sinVacios<T extends Record<string, unknown>>(o: T): T | undefined {
  const limpio = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
  return Object.keys(limpio).length ? limpio : undefined;
}

const opcional = <T>(v: unknown, leer: (v: unknown) => T): T | undefined => (v === undefined || v === null || v === '' ? undefined : leer(v));

const fecha = (v: unknown, que: string): string => {
  if (typeof v !== 'string' || !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) throw new NoVale(`${que}: tiene que ser una fecha como 12-24 (mes-día).`);
  return v;
};

/** Luminancia relativa (WCAG) de un color #rrggbb. */
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** El contraste (WCAG) entre dos colores #rrggbb: de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * El texto tiene que leerse (AA: 4,5) sobre el fondo y sobre las superficies, también el
 * tenue: con lo que cambia encima de la paleta `base` (la de la de serie).
 */
function comprobarContraste(paleta: Record<string, string>, base: Record<string, string>): void {
  const p: Record<string, string | undefined> = { ...base, ...paleta };
  const pares: [string, string, string][] = [
    ['texto', 'fondo', 'El texto sobre el fondo'],
    ['texto', 'superficie', 'El texto sobre las superficies'],
    ['textoTenue', 'superficie', 'El texto tenue sobre las superficies'],
  ];
  for (const [t, f, que] of pares) {
    if (!p[t] || !p[f]) continue;
    const c = contraste(p[t]!, p[f]!);
    if (c < 4.5) throw new NoVale(`${que} no se lee bien (contraste ${c.toFixed(1)}; hace falta al menos 4,5).`);
  }
}

function leerPaleta(v: unknown, base: Record<string, string>): Record<string, string> | undefined {
  if (!esObjeto(v)) throw new NoVale('La paleta no vale.');
  const paleta: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(v)) {
    if (!(COLORES_SKIN as readonly string[]).includes(clave)) throw new NoVale(`La paleta no tiene el color «${clave}».`);
    if (valor !== undefined && valor !== null && valor !== '') paleta[clave] = color(valor, `El color «${clave}»`);
  }
  comprobarContraste(paleta, base);
  return Object.keys(paleta).length ? paleta : undefined;
}

/** Los ajustes del efecto propio: sus capas (imagen y giro), cómo se mueve, su tamaño y su velocidad. */
function leerPropio(v: unknown, que: string, recurso: Archivo): EfectoPropioDto {
  if (!esObjeto(v)) throw new NoVale(`${que}: faltan sus imágenes y cómo se mueve.`);
  if (!Array.isArray(v.capas) || v.capas.length === 0) throw new NoVale(`${que}: necesita al menos una imagen.`);
  if (v.capas.length > MAX_CAPAS_PROPIO) throw new NoVale(`${que}: como mucho ${MAX_CAPAS_PROPIO} capas.`);
  const capas = v.capas.map((c, i) => {
    const capa = `${que}, la capa ${i + 1}`;
    if (!esObjeto(c)) throw new NoVale(`${capa} no vale.`);
    if (!(GIROS_PROPIO as readonly unknown[]).includes(c.giro)) throw new NoVale(`${capa}: di si gira (horario o antihorario) o no.`);
    return {
      imagen: recurso(c.imagen, `${capa}, su imagen`, IMAGEN),
      giro: c.giro as EfectoPropioDto['capas'][number]['giro'],
      ...(c.giro === 'no' ? {} : { vueltas: numero(c.vueltas, `${capa}, sus vueltas por minuto`, 1, 60) }),
    };
  });
  if (!(MOVIMIENTOS_PROPIO as readonly unknown[]).includes(v.movimiento)) throw new NoVale(`${que}: di cómo se mueve.`);
  if (!Array.isArray(v.tamano) || v.tamano.length !== 2) throw new NoVale(`${que}: di su tamaño (el mínimo y el máximo).`);
  const tamano: [number, number] = [numero(v.tamano[0], `${que}, su tamaño mínimo`, 8, 300), numero(v.tamano[1], `${que}, su tamaño máximo`, 8, 300)];
  if (tamano[0] > tamano[1]) throw new NoVale(`${que}: el tamaño mínimo no puede ser mayor que el máximo.`);
  return {
    capas,
    movimiento: v.movimiento as EfectoPropioDto['movimiento'],
    tamano,
    velocidad: numero(v.velocidad, `${que}, su velocidad`, 5, 300),
    ...(v.brillo === true ? { brillo: true } : {}),
  };
}

function leerEfectos(v: unknown, recurso: Archivo): DefinicionSkinDto['efectos'] {
  if (!Array.isArray(v)) throw new NoVale('Los efectos no valen.');
  if (v.length > MAX_EFECTOS) throw new NoVale(`Una skin puede llevar como mucho ${MAX_EFECTOS} efectos.`);
  const efectos = v.map((e, i) => {
    const que = `El efecto ${i + 1}`;
    if (!esObjeto(e) || !([...EFECTOS_SKIN, EFECTO_PROPIO] as readonly unknown[]).includes(e.efecto)) throw new NoVale(`${que} no existe.`);
    if (!['siempre', 'dia', 'noche'].includes(e.cuando as string)) throw new NoVale(`${que}: di si sale siempre, de día o de noche.`);
    if (e.efecto === EFECTO_PROPIO) {
      return {
        efecto: EFECTO_PROPIO,
        intensidad: numero(e.intensidad, `${que}, su intensidad`, 0, 1),
        cuando: e.cuando as 'siempre' | 'dia' | 'noche',
        propio: leerPropio(e.propio, que, recurso),
      };
    }
    const colores = opcional(e.colores, (c) => {
      if (!Array.isArray(c) || c.length > 4) throw new NoVale(`${que}: como mucho 4 colores.`);
      return c.map((x) => color(x, `${que}, su color`));
    });
    return {
      efecto: e.efecto as string,
      intensidad: numero(e.intensidad, `${que}, su intensidad`, 0, 1),
      ...(colores?.length ? { colores } : {}),
      cuando: e.cuando as 'siempre' | 'dia' | 'noche',
    };
  });
  return efectos.length ? efectos : undefined;
}

function leerFondo(fo: Record<string, unknown>, recurso: Archivo): DefinicionSkinDto['fondo'] {
  // Sin tipo, el de su archivo
  const tipo = fo.tipo ?? (typeof fo.url === 'string' && (VIDEO as string[]).includes(extension(fo.url.split(/[?#]/)[0])) ? 'video' : 'imagen');
  if (tipo !== 'imagen' && tipo !== 'video') throw new NoVale('El fondo es una imagen o un vídeo.');
  return {
    url: recurso(fo.url, 'El fondo', tipo === 'video' ? VIDEO : IMAGEN),
    tipo,
    ...sinVacios({
      poster: opcional(fo.poster, (x) => recurso(x, 'El fotograma fijo del fondo', IMAGEN)),
      velo: opcional(fo.velo, (x) => numero(x, 'El velo del fondo', 0, 1)),
    }),
  };
}

/** Cada parte de la definición: cómo se lee. */
function leerDefinicion(v: Record<string, unknown>, recurso: Archivo, paletaBase: Record<string, string>): DefinicionSkinDto {
  const conocidas = ['descripcion', 'temporada', 'paleta', 'fuentes', 'fondo', 'efectos', 'sinCielo', 'resplandor', 'ficha', 'camara', 'plaza', 'vela', 'mano', 'manos', 'sonidos'];
  const otra = Object.keys(v).find((k) => !conocidas.includes(k));
  if (otra) throw new NoVale(`Una skin no tiene «${otra}».`);
  const parte = (clave: string) => {
    const p = v[clave];
    if (p === undefined || p === null) return undefined;
    if (!esObjeto(p)) throw new NoVale(`«${clave}» no vale.`);
    return p;
  };

  const descripcion = opcional(v.descripcion, (d) => {
    if (typeof d !== 'string' || d.trim().length > MAX_DESCRIPCION) throw new NoVale(`La descripción puede tener como mucho ${MAX_DESCRIPCION} caracteres.`);
    return d.trim() || undefined;
  });
  const t = parte('temporada');
  const f = parte('fuentes');
  const fo = parte('fondo');
  const r = parte('resplandor');
  const fi = parte('ficha');
  const c = parte('camara');
  const pl = parte('plaza');
  const s = parte('sonidos');
  const ve = parte('vela');
  const mano = opcional(v.mano, (x) => {
    if (!(MANOS_SKIN as readonly unknown[]).includes(x)) throw new NoVale(`La mano tiene que ser una de estas: ${MANOS_SKIN.join(', ')}.`);
    return x as string;
  });
  // Una mano propia: su imagen por gesto (los que falten, de la mano que elija cada uno)
  const manos = opcional(v.manos, (mm) => {
    if (!esObjeto(mm)) throw new NoVale('Las manos no valen.');
    const gestos: Record<string, string> = {};
    for (const [forma, url] of Object.entries(mm)) {
      if (!(FORMAS_MANO_SKIN as readonly string[]).includes(forma)) throw new NoVale(`La mano no tiene el gesto «${forma}».`);
      if (url) gestos[forma] = recurso(url, `La mano «${forma}»`, IMAGEN);
    }
    return Object.keys(gestos).length ? gestos : undefined;
  });

  const ciudad = pl && opcional(pl.ciudad, (cc) => {
    if (!esObjeto(cc)) throw new NoVale('La ciudad no vale.');
    const capas: Record<string, string> = {};
    for (const [capa, url] of Object.entries(cc)) {
      if (!(CAPAS_CIUDAD as readonly string[]).includes(capa)) throw new NoVale(`La ciudad no tiene la capa «${capa}».`);
      if (url) capas[capa] = recurso(url, `La capa «${capa}» de la ciudad`, IMAGEN);
    }
    return Object.keys(capas).length ? capas : undefined;
  });
  // Una silla propia: sus imágenes por ángulo (los que falten, de la silla elegida)
  const sillas = pl && opcional(pl.sillas, (ss) => {
    if (!esObjeto(ss)) throw new NoVale('Las sillas no valen.');
    const angulos: Record<string, string> = {};
    for (const [angulo, url] of Object.entries(ss)) {
      if (!(ANGULOS_SILLA as readonly string[]).includes(angulo)) throw new NoVale(`La silla no tiene el ángulo «${angulo}».`);
      if (url) angulos[angulo] = recurso(url, `La silla vista desde «${angulo}»`, IMAGEN);
    }
    return Object.keys(angulos).length ? angulos : undefined;
  });

  return sinVacios({
    descripcion,
    temporada: t && { desde: fecha(t.desde, 'El principio de la temporada'), hasta: fecha(t.hasta, 'El final de la temporada') },
    paleta: opcional(v.paleta, (x) => leerPaleta(x, paletaBase)),
    fuentes: f && sinVacios({
      titulos: opcional(f.titulos, (x) => fuente(x, 'La fuente de los títulos', recurso)),
      rotulos: opcional(f.rotulos, (x) => fuente(x, 'La fuente de los rótulos', recurso)),
    }),
    fondo: fo && leerFondo(fo, recurso),
    efectos: opcional(v.efectos, (x) => leerEfectos(x, recurso)),
    sinCielo: opcional(v.sinCielo, (x) => {
      if (typeof x !== 'boolean') throw new NoVale('Quitar el cielo estrellado: sí o no.');
      return x || undefined;
    }),
    resplandor: r && {
      color: color(r.color, 'El color del resplandor'),
      intensidad: numero(r.intensidad, 'La intensidad del resplandor', 0, 1),
      latido: r.latido === true,
    },
    ficha: fi && sinVacios({
      anverso: opcional(fi.anverso, (x) => recurso(x, 'El anverso de las fichas', IMAGEN)),
      reverso: opcional(fi.reverso, (x) => recurso(x, 'El reverso de las fichas', IMAGEN)),
      reversoMuerta: opcional(fi.reversoMuerta, (x) => recurso(x, 'El reverso de las fichas de los muertos', IMAGEN)),
      marco: opcional(fi.marco, (x) => recurso(x, 'El marco de las fichas', IMAGEN)),
      sudario: opcional(fi.sudario, (x) => recurso(x, 'El sudario', IMAGEN)),
    }),
    camara: c && sinVacios({
      marco: opcional(c.marco, (x) => recurso(x, 'El marco de las cámaras', IMAGEN)),
      corte: opcional(c.corte, (x) => numero(x, 'El corte del marco de las cámaras', 1, 200)),
      grosor: opcional(c.grosor, (x) => numero(x, 'El grosor del marco de las cámaras', 1, 40)),
      borde: opcional(c.borde, (x) => color(x, 'El borde de las cámaras')),
      aro: opcional(c.aro, (x) => color(x, 'El aro al hablar')),
    }),
    plaza: pl && sinVacios({
      silla: opcional(pl.silla, (x) => {
        if (!(SILLAS_SKIN as readonly unknown[]).includes(x)) throw new NoVale(`La silla tiene que ser una de estas: ${SILLAS_SKIN.join(', ')}.`);
        return x as string;
      }),
      halo: opcional(pl.halo, (x) => color(x, 'El halo de la plaza')),
      sillas,
      ciudad,
      audiodescripcion: opcional(pl.audiodescripcion, (a) => {
        if (!esObjeto(a)) throw new NoVale('La audiodescripción de la ciudad no vale.');
        const texto = (t: unknown, que: string) =>
          opcional(t, (x) => {
            if (typeof x !== 'string' || x.trim().length > MAX_DESCRIPCION) throw new NoVale(`${que}: un texto de como mucho ${MAX_DESCRIPCION} caracteres.`);
            return x.trim() || undefined;
          });
        return sinVacios({ anochecer: texto(a.anochecer, 'Lo que se oye al anochecer'), amanecer: texto(a.amanecer, 'Lo que se oye al amanecer') });
      }),
    }),
    vela: ve && sinVacios({
      cera: opcional(ve.cera, (x) => color(x, 'La cera de las velas')),
      llama: opcional(ve.llama, (x) => color(x, 'La llama de las velas')),
    }),
    mano,
    manos,
    sonidos: s && sinVacios({
      ambiente: opcional(s.ambiente, (x) => recurso(x, 'El sonido de ambiente', AUDIO)),
      ambienteDia: opcional(s.ambienteDia, (x) => recurso(x, 'El sonido de ambiente de día', AUDIO)),
      ambienteNoche: opcional(s.ambienteNoche, (x) => recurso(x, 'El sonido de ambiente de noche', AUDIO)),
      volumen: opcional(s.volumen, (x) => numero(x, 'El volumen del ambiente', 0, 1)),
      gong: opcional(s.gong, (x) => recurso(x, 'El sonido del gong', AUDIO)),
      voto: opcional(s.voto, (x) => recurso(x, 'El sonido de cada voto', AUDIO)),
      sinVoto: opcional(s.sinVoto, (x) => recurso(x, 'El sonido de quien no vota', AUDIO)),
      cuentaAtras: opcional(s.cuentaAtras, (x) => recurso(x, 'El sonido de la cuenta atrás', AUDIO)),
    }),
  }) ?? {};
}

/**
 * La definición limpia (solo lo que vale, sin vacíos) y en JSON, o por qué no vale. Los
 * archivos, como los da `recurso`: por defecto, relativos a la skin. El contraste del
 * texto se mide con su paleta encima de `paletaBase` (la de la de serie).
 */
export function prepararDefinicion(
  valor: unknown,
  recurso: Archivo = archivoRelativo,
  paletaBase: Record<string, string> = {},
): { definicion: DefinicionSkinDto; json: string } | { error: string } {
  if (!esObjeto(valor)) return { error: 'La definición de la skin no vale.' };
  try {
    const definicion = leerDefinicion(valor, recurso, paletaBase);
    const json = JSON.stringify(definicion);
    if (json.length > MAX_DEFINICION) return { error: 'La definición de la skin es demasiado grande.' };
    return { definicion, json };
  } catch (e) {
    if (e instanceof NoVale) return { error: e.message };
    throw e;
  }
}

/** Todos los archivos que usa una skin (las fuentes de la sala no son archivos suyos). */
export function archivosDe(d: DefinicionSkinDto): string[] {
  const usados: string[] = [];
  mapearArchivos(d, (v) => {
    usados.push(v);
    return v;
  });
  return usados;
}

// --- Las piezas que son archivos ---

const leerRuta = (o: unknown, ruta: string[]): unknown => ruta.reduce<unknown>((x, k) => (esObjeto(x) ? x[k] : undefined), o);

/** Pone (o, con undefined, quita) el valor en esa ruta, creando lo que falte por el camino. */
function escribirRuta(o: Record<string, unknown>, ruta: string[], valor: unknown): void {
  let x = o;
  for (const k of ruta.slice(0, -1)) {
    if (x[k] === undefined) {
      if (valor === undefined) return;
      x[k] = {};
    }
    if (!esObjeto(x[k])) return;
    x = x[k] as Record<string, unknown>;
  }
  const ultima = ruta[ruta.length - 1];
  if (valor === undefined) delete x[ultima];
  else x[ultima] = valor;
}

/** Sin los objetos que se han quedado vacíos. */
function sinObjetosVacios(o: Record<string, unknown>): Record<string, unknown> {
  const limpio: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (esObjeto(v)) {
      const dentro = sinObjetosVacios(v);
      if (Object.keys(dentro).length) limpio[k] = dentro;
    } else if (v !== undefined) limpio[k] = v;
  }
  return limpio;
}

/**
 * La definición con cada archivo cambiado por lo que diga `f` (undefined: lo quita),
 * que recibe también el nombre fijo de su pieza y si lo es (las capas del efecto propio,
 * no: se nombran siempre en el yml, y no se pueden quitar).
 */
export function mapearArchivos(d: DefinicionSkinDto, f: (valor: string, pieza: { nombre: string; fija: boolean }) => string | undefined): DefinicionSkinDto {
  const copia = structuredClone(d) as Record<string, unknown>;
  for (const p of PIEZAS) {
    const v = leerRuta(copia, p.ruta);
    if (typeof v !== 'string' || (p.ruta[0] === 'fuentes' && (FUENTES_SALA as readonly string[]).includes(v))) continue;
    escribirRuta(copia, p.ruta, f(v, { nombre: p.nombre, fija: true }));
  }
  const efectos = copia.efectos as DefinicionSkinDto['efectos'];
  efectos?.forEach((e, i) =>
    e.propio?.capas.forEach((c, j) => {
      c.imagen = f(c.imagen, { nombre: nombreCapaPropia(i, j), fija: false }) ?? c.imagen;
    }),
  );
  return sinObjetosVacios(copia) as DefinicionSkinDto;
}

const extension = (archivo: string): string => archivo.slice(archivo.lastIndexOf('.') + 1);

// --- Una skin guardada ---

/** Lo que dice una skin guardada además de lo que cambia: su nombre, de quién hereda y si está publicada. */
export interface CabeceraSkin {
  nombre: string;
  /** De quién hereda (null: nadie, solo la de serie). */
  hereda: string | null;
  publicada: boolean;
}

/** Una skin guardada, comprobada: su cabecera y lo que cambia ella (con los archivos relativos a ella). */
export type SkinLeida = { cabecera: CabeceraSkin; propia: DefinicionSkinDto } | { cabecera: CabeceraSkin; error: string };

/** El id de una skin: minúsculas, números y guiones. */
export const esIdSkin = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(v);

/** Un id a partir del nombre de la skin: sin tildes, en minúsculas y con guiones. */
export function idDeNombre(nombre: string): string {
  const id = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return id || 'skin';
}

/**
 * Comprueba lo que guarda una skin (y que sus archivos están), con el contraste medido
 * encima de `paletaBase` (la de la de serie). Una que no vale dice por qué.
 */
export function validarSkin(guardada: Pick<SkinGuardadaDto, 'id' | 'datos' | 'error' | 'archivos'>, paletaBase: Record<string, string> = {}): SkinLeida {
  const { id } = guardada;
  const deSerie = id === SKIN_DE_SERIE;
  const porDefecto: CabeceraSkin = { nombre: id, hereda: deSerie ? null : SKIN_DE_SERIE, publicada: false };
  if (guardada.error) return { cabecera: porDefecto, error: guardada.error };
  const { nombre, hereda, publicada, ...definicion } = guardada.datos;
  const limpio = nombre === undefined ? { nombre: id } : nombreDeSkin(nombre);
  const cabecera: CabeceraSkin = {
    nombre: 'nombre' in limpio ? limpio.nombre : id,
    hereda: deSerie ? null : esIdSkin(hereda) ? hereda : SKIN_DE_SERIE,
    publicada: !deSerie && publicada === true,
  };
  if ('error' in limpio) return { cabecera, error: limpio.error };
  if (hereda !== undefined && hereda !== null && !esIdSkin(hereda)) return { cabecera, error: 'De quién hereda: el id de otra skin.' };
  if (publicada !== undefined && typeof publicada !== 'boolean') return { cabecera, error: 'Publicada: true o false.' };
  const preparada = prepararDefinicion(definicion, archivoRelativo, deSerie ? {} : paletaBase);
  if ('error' in preparada) return { cabecera, error: preparada.error };
  const falta = archivosDe(preparada.definicion).find((a) => !(a in guardada.archivos));
  if (falta) return { cabecera, error: `Falta el archivo ${falta}.` };
  return { cabecera, propia: preparada.definicion };
}

/** Lo que se guarda de una skin: su cabecera y lo que cambia (de quién hereda, solo si no es de la de serie). */
export function datosDeSkin(cabecera: CabeceraSkin, propia: DefinicionSkinDto): DatosSkinDto {
  return {
    nombre: cabecera.nombre,
    ...(cabecera.hereda && cabecera.hereda !== SKIN_DE_SERIE ? { hereda: cabecera.hereda } : {}),
    publicada: cabecera.publicada,
    ...propia,
  };
}

// --- La herencia ---

/** Lo que no se hereda: es de cada skin. */
const NO_SE_HEREDA = ['descripcion', 'temporada'];
/** Lo que se hereda (o se cambia) entero, no por partes. */
const SE_HEREDA_ENTERO = ['fondo', 'resplandor', 'efectos'];

function fundir(base: Record<string, unknown>, encima: Record<string, unknown>): Record<string, unknown> {
  const r = { ...base };
  for (const [k, v] of Object.entries(encima)) r[k] = esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  return r;
}

/** Lo que se ve de una skin que hereda de `base`: lo suyo encima de lo heredado, por partes. */
export function fusionar(base: DefinicionSkinDto, encima: DefinicionSkinDto): DefinicionSkinDto {
  const r: Record<string, unknown> = Object.fromEntries(Object.entries(base).filter(([k]) => !NO_SE_HEREDA.includes(k)));
  for (const [k, v] of Object.entries(encima)) {
    r[k] = !SE_HEREDA_ENTERO.includes(k) && esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  }
  return r as DefinicionSkinDto;
}

/** De qué skin sale cada valor (clave con puntos, como «plaza.ciudad.sol») de lo que se hereda de esas capas. */
export function procedencias(capas: { id: string; definicion: DefinicionSkinDto }[]): Record<string, string> {
  const de: Record<string, string> = {};
  const recorrer = (o: Record<string, unknown>, prefijo: string, id: string) => {
    for (const [k, v] of Object.entries(o)) {
      const clave = prefijo ? `${prefijo}.${k}` : k;
      if (!prefijo && NO_SE_HEREDA.includes(k)) continue;
      if (esObjeto(v) && !(!prefijo && SE_HEREDA_ENTERO.includes(k))) recorrer(v, clave, id);
      else de[clave] = id;
    }
  };
  for (const c of capas) recorrer(c.definicion as Record<string, unknown>, '', c.id);
  return de;
}

/**
 * La cadena de herencia de una skin: de la de serie hasta ella (sus ids), o por qué no
 * vale (una madre que no existe, un ciclo o demasiadas). `madre` da de quién hereda cada
 * una (null: de nadie; undefined: no existe).
 */
export function cadenaDe(id: string, madre: (id: string) => string | null | undefined): string[] | { error: string } {
  const cadena: string[] = [];
  let actual: string | null = id;
  while (actual !== null) {
    if (cadena.includes(actual)) return { error: `La herencia da la vuelta: ${[actual, ...cadena].join(' ← ')}.` };
    const siguiente = madre(actual);
    if (siguiente === undefined) return { error: actual === id ? 'Esa skin no existe.' : `Hereda de «${actual}», que no existe.` };
    cadena.unshift(actual);
    if (cadena.length > MAX_HERENCIA) return { error: `Como mucho ${MAX_HERENCIA - 1} skins una encima de otra.` };
    actual = siguiente;
  }
  return cadena;
}

/** Si la fecha «MM-DD» cae en la temporada (si desde > hasta, cruza el año). */
export function enTemporada(mesDia: string, { desde, hasta }: { desde: string; hasta: string }): boolean {
  return desde <= hasta ? mesDia >= desde && mesDia <= hasta : mesDia >= desde || mesDia <= hasta;
}

/** Los días que dura una temporada (para quedarse con la más concreta). */
function diasDe({ desde, hasta }: { desde: string; hasta: string }): number {
  const dia = (md: string) => Date.UTC(2001, Number(md.slice(0, 2)) - 1, Number(md.slice(3)));
  const d = (dia(hasta) - dia(desde)) / 86_400_000;
  return d >= 0 ? d : d + 365;
}

/**
 * La skin de temporada que toca ese día: de las publicadas con temporada que lo
 * incluye, la más concreta (la que dura menos) y, si empatan, la última cambiada.
 */
export function skinDeTemporada<T extends Pick<SkinDto, 'publicada' | 'definicion' | 'actualizadaEn'>>(skins: T[], hoy: Date): T | null {
  const mesDia = `${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const candidatas = skins.filter((s) => s.publicada && s.definicion.temporada && enTemporada(mesDia, s.definicion.temporada));
  candidatas.sort(
    (a, b) => diasDe(a.definicion.temporada!) - diasDe(b.definicion.temporada!) || b.actualizadaEn.localeCompare(a.actualizadaEn),
  );
  return candidatas[0] ?? null;
}
