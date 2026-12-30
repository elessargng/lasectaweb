import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { EfectoPropioDto } from '../../dto/skins/EfectoPropioDto';
import { EFECTO_PROPIO, EFECTOS_SKIN, GIROS_PROPIO, MOVIMIENTOS_PROPIO } from './catalogoDeSkin';
import { color, esObjeto, IMAGEN, NoVale, numero, opcional, type Archivo } from './lectura';

const MAX_EFECTOS = 6;
const MAX_CAPAS_PROPIO = 4;
const CUANDO = ['siempre', 'dia', 'noche'];

type Efecto = NonNullable<DefinicionSkinDto['efectos']>[number];
type Capa = EfectoPropioDto['capas'][number];

/** Una capa del efecto propio: su imagen y si gira (y cuánto). */
function leerCapa(c: unknown, capa: string, recurso: Archivo): Capa {
  if (!esObjeto(c)) throw new NoVale(`${capa} no vale.`);
  if (!(GIROS_PROPIO as readonly unknown[]).includes(c.giro)) throw new NoVale(`${capa}: di si gira (horario o antihorario) o no.`);
  const imagen = recurso(c.imagen, `${capa}, su imagen`, IMAGEN);
  const vueltas = c.giro === 'no' ? {} : { vueltas: numero(c.vueltas, `${capa}, sus vueltas por minuto`, 1, 60) };
  return { imagen, giro: c.giro as Capa['giro'], ...vueltas };
}

function leerCapas(v: unknown, que: string, recurso: Archivo): Capa[] {
  if (!Array.isArray(v) || v.length === 0) throw new NoVale(`${que}: necesita al menos una imagen.`);
  if (v.length > MAX_CAPAS_PROPIO) throw new NoVale(`${que}: como mucho ${MAX_CAPAS_PROPIO} capas.`);
  return v.map((c, i) => leerCapa(c, `${que}, la capa ${i + 1}`, recurso));
}

/** El tamaño de lo que cae: el mínimo y el máximo. */
function leerTamano(v: unknown, que: string): [number, number] {
  if (!Array.isArray(v) || v.length !== 2) throw new NoVale(`${que}: di su tamaño (el mínimo y el máximo).`);
  const tamano: [number, number] = [numero(v[0], `${que}, su tamaño mínimo`, 8, 300), numero(v[1], `${que}, su tamaño máximo`, 8, 300)];
  if (tamano[0] > tamano[1]) throw new NoVale(`${que}: el tamaño mínimo no puede ser mayor que el máximo.`);
  return tamano;
}

/** Los ajustes del efecto propio: sus capas (imagen y giro), cómo se mueve, su tamaño y su velocidad. */
function leerPropio(v: unknown, que: string, recurso: Archivo): EfectoPropioDto {
  if (!esObjeto(v)) throw new NoVale(`${que}: faltan sus imágenes y cómo se mueve.`);
  const capas = leerCapas(v.capas, que, recurso);
  if (!(MOVIMIENTOS_PROPIO as readonly unknown[]).includes(v.movimiento)) throw new NoVale(`${que}: di cómo se mueve.`);
  const movimiento = v.movimiento as EfectoPropioDto['movimiento'];
  const tamano = leerTamano(v.tamano, que);
  return { capas, movimiento, tamano, velocidad: numero(v.velocidad, `${que}, su velocidad`, 5, 300), ...(v.brillo === true ? { brillo: true } : {}) };
}

function efectoPropio(e: Record<string, unknown>, que: string, recurso: Archivo): Efecto {
  const intensidad = numero(e.intensidad, `${que}, su intensidad`, 0, 1);
  return { efecto: EFECTO_PROPIO, intensidad, cuando: e.cuando as Efecto['cuando'], propio: leerPropio(e.propio, que, recurso) };
}

function leerColores(c: unknown, que: string): string[] {
  if (!Array.isArray(c) || c.length > 4) throw new NoVale(`${que}: como mucho 4 colores.`);
  return c.map((x) => color(x, `${que}, su color`));
}

function efectoDeLaSala(e: Record<string, unknown>, que: string): Efecto {
  const colores = opcional(e.colores, (c) => leerColores(c, que));
  const intensidad = numero(e.intensidad, `${que}, su intensidad`, 0, 1);
  return { efecto: e.efecto as string, intensidad, ...(colores?.length ? { colores } : {}), cuando: e.cuando as Efecto['cuando'] };
}

function leerEfecto(e: unknown, que: string, recurso: Archivo): Efecto {
  if (!esObjeto(e) || !([...EFECTOS_SKIN, EFECTO_PROPIO] as readonly unknown[]).includes(e.efecto)) throw new NoVale(`${que} no existe.`);
  if (!CUANDO.includes(e.cuando as string)) throw new NoVale(`${que}: di si sale siempre, de día o de noche.`);
  return e.efecto === EFECTO_PROPIO ? efectoPropio(e, que, recurso) : efectoDeLaSala(e, que);
}

/** Los efectos de una skin: los de la sala (con sus colores) y el propio (con sus ajustes). */
export function leerEfectos(v: unknown, recurso: Archivo): DefinicionSkinDto['efectos'] {
  if (!Array.isArray(v)) throw new NoVale('Los efectos no valen.');
  if (v.length > MAX_EFECTOS) throw new NoVale(`Una skin puede llevar como mucho ${MAX_EFECTOS} efectos.`);
  const efectos = v.map((e, i) => leerEfecto(e, `El efecto ${i + 1}`, recurso));
  return efectos.length ? efectos : undefined;
}
