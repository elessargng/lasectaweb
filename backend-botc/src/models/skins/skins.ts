import { RUTA_UPLOADS } from '@lasecta/backend-comun/config/uploads';
import type { FormatoArchivo, ReglaArchivo } from '@lasecta/backend-comun/models/archivos';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { EfectoPropioDto } from '../../dto/skins/EfectoPropioDto';
import type { SkinDto } from '../../dto/skins/SkinDto';

/**
 * Las reglas de las skins de la sala de juego: qué puede cambiar cada una (y con qué
 * valores), cuál toca por temporada y qué archivos se pueden subir para ellas.
 */

/** La colección (carpeta de las subidas) de los archivos de las skins. */
export const COLECCION_SKINS = 'skins';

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
const IMAGEN: FormatoArchivo[] = ['jpg', 'png', 'webp', 'gif'];
const VIDEO: FormatoArchivo[] = ['mp4', 'webm'];
const AUDIO: FormatoArchivo[] = ['mp3', 'ogg'];
const FUENTE: FormatoArchivo[] = ['woff2', 'ttf', 'otf'];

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

/** Una ruta de un archivo subido para las skins, de alguno de esos formatos. */
function recurso(v: unknown, que: string, formatos: FormatoArchivo[]): string {
  const patron = new RegExp(`^${RUTA_UPLOADS}/${COLECCION_SKINS}/[0-9a-f-]{36}\\.(${formatos.join('|')})$`);
  if (typeof v !== 'string' || !patron.test(v)) throw new NoVale(`${que}: tiene que ser un archivo subido (${formatos.join(', ')}).`);
  return v;
}

/** Una fuente: una de las de la sala (por su nombre) o una subida. */
function fuente(v: unknown, que: string): string {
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

/** Los colores de siempre de la sala que importan para el contraste del texto. */
const PALETA_DE_SIEMPRE = { fondo: '#0b0914', superficie: '#13101f', texto: '#ebe2cc', textoTenue: '#aba18c' };

/** El texto tiene que leerse (AA: 4,5) sobre el fondo y sobre las superficies, también el tenue. */
function comprobarContraste(paleta: Record<string, string>): void {
  const p = { ...PALETA_DE_SIEMPRE, ...paleta };
  const pares: [string, string, string][] = [
    ['texto', 'fondo', 'El texto sobre el fondo'],
    ['texto', 'superficie', 'El texto sobre las superficies'],
    ['textoTenue', 'superficie', 'El texto tenue sobre las superficies'],
  ];
  for (const [t, f, que] of pares) {
    const c = contraste(p[t as keyof typeof p], p[f as keyof typeof p]);
    if (c < 4.5) throw new NoVale(`${que} no se lee bien (contraste ${c.toFixed(1)}; hace falta al menos 4,5).`);
  }
}

function leerPaleta(v: unknown): Record<string, string> | undefined {
  if (!esObjeto(v)) throw new NoVale('La paleta no vale.');
  const paleta: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(v)) {
    if (!(COLORES_SKIN as readonly string[]).includes(clave)) throw new NoVale(`La paleta no tiene el color «${clave}».`);
    if (valor !== undefined && valor !== null && valor !== '') paleta[clave] = color(valor, `El color «${clave}»`);
  }
  comprobarContraste(paleta);
  return Object.keys(paleta).length ? paleta : undefined;
}

/** Los ajustes del efecto propio: sus capas (imagen y giro), cómo se mueve, su tamaño y su velocidad. */
function leerPropio(v: unknown, que: string): EfectoPropioDto {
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

function leerEfectos(v: unknown): DefinicionSkinDto['efectos'] {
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
        propio: leerPropio(e.propio, que),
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

function leerFondo(fo: Record<string, unknown>): DefinicionSkinDto['fondo'] {
  if (fo.tipo !== 'imagen' && fo.tipo !== 'video') throw new NoVale('El fondo es una imagen o un vídeo.');
  return {
    url: recurso(fo.url, 'El fondo', fo.tipo === 'video' ? VIDEO : IMAGEN),
    tipo: fo.tipo,
    ...sinVacios({
      poster: opcional(fo.poster, (x) => recurso(x, 'El fotograma fijo del fondo', IMAGEN)),
      velo: opcional(fo.velo, (x) => numero(x, 'El velo del fondo', 0, 1)),
    }),
  };
}

/** Cada parte de la definición: cómo se lee. */
function leerDefinicion(v: Record<string, unknown>): DefinicionSkinDto {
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
    paleta: opcional(v.paleta, leerPaleta),
    fuentes: f && sinVacios({
      titulos: opcional(f.titulos, (x) => fuente(x, 'La fuente de los títulos')),
      rotulos: opcional(f.rotulos, (x) => fuente(x, 'La fuente de los rótulos')),
    }),
    fondo: fo && leerFondo(fo),
    efectos: opcional(v.efectos, leerEfectos),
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

/** La definición limpia (solo lo que vale, sin vacíos) y en JSON, o por qué no vale. */
export function prepararDefinicion(valor: unknown): { definicion: DefinicionSkinDto; json: string } | { error: string } {
  if (!esObjeto(valor)) return { error: 'La definición de la skin no vale.' };
  try {
    const definicion = leerDefinicion(valor);
    const json = JSON.stringify(definicion);
    if (json.length > MAX_DEFINICION) return { error: 'La definición de la skin es demasiado grande.' };
    return { definicion, json };
  } catch (e) {
    if (e instanceof NoVale) return { error: e.message };
    throw e;
  }
}

/** Todos los archivos que usa una skin (las fuentes de la sala no son archivos suyos). */
export function recursosDe(d: DefinicionSkinDto): string[] {
  return [
    d.fuentes?.titulos,
    d.fuentes?.rotulos,
    d.fondo?.url,
    d.fondo?.poster,
    ...Object.values(d.ficha ?? {}),
    d.camara?.marco,
    ...Object.values(d.plaza?.sillas ?? {}),
    ...Object.values(d.manos ?? {}),
    ...(d.efectos ?? []).flatMap((e) => e.propio?.capas.map((c) => c.imagen) ?? []),
    ...Object.values(d.plaza?.ciudad ?? {}),
    d.sonidos?.ambiente,
    d.sonidos?.ambienteDia,
    d.sonidos?.ambienteNoche,
    d.sonidos?.gong,
    d.sonidos?.voto,
    d.sonidos?.sinVoto,
    d.sonidos?.cuentaAtras,
  ].filter((r): r is string => typeof r === 'string' && !(FUENTES_SALA as readonly string[]).includes(r));
}

/** Los archivos que usaba `antes` y ya no usa ninguna de las skins de `ahora`: se pueden borrar. */
export function recursosSobrantes(antes: DefinicionSkinDto, ahora: DefinicionSkinDto[]): string[] {
  const usados = new Set(ahora.flatMap(recursosDe));
  return [...new Set(recursosDe(antes))].filter((r) => !usados.has(r));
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
export function skinDeTemporada(skins: SkinDto[], hoy: Date): SkinDto | null {
  const mesDia = `${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const candidatas = skins.filter((s) => s.publicada && s.definicion.temporada && enTemporada(mesDia, s.definicion.temporada));
  candidatas.sort(
    (a, b) => diasDe(a.definicion.temporada!) - diasDe(b.definicion.temporada!) || b.actualizadaEn.localeCompare(a.actualizadaEn),
  );
  return candidatas[0] ?? null;
}
