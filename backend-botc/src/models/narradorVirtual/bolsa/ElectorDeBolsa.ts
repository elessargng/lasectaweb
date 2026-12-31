import type { PersonajeDeGuion } from '../../catalogo/PersonajeDeGuion';
import {
  categoriasDeHuecos,
  CATEGORIAS_ALDEANOS,
  CATEGORIAS_INFORMACION,
  CONCEPTOS_BIEN,
  CONCEPTOS_MAL,
  NOMBRE_CATEGORIA,
  otraCategoria,
  sortearConceptos,
  type CategoriaAldeano,
  type Conceptos,
} from './conceptos';
import { HuecosDeBolsa, type PiezasDeBolsa } from './HuecosDeBolsa';

/** Lo que ha salido pero no va en la bolsa (el Borracho) y el aldeano que cree ser (su ficha sí va). */
export interface FueraDeLaBolsa {
  personaje: string;
  creeSer: string | null;
}

export interface BolsaElegida {
  personajes: string[];
  fuera: FueraDeLaBolsa[];
  /** Los conceptos sorteados y la categoría de cada hueco de aldeano (en orden). */
  conceptos: Conceptos;
  categorias: CategoriaAldeano[];
}

const esDeCategoria = (c: CategoriaAldeano) => (p: PersonajeDeGuion) => p.tipo === 'townsfolk' && CATEGORIAS_ALDEANOS[c].includes(p.id);

/**
 * Elige la bolsa hueco a hueco y como se hace a mano, con un concepto del bien y
 * uno del mal sorteados (ver conceptos): primero el demonio y los esbirros (el
 * primero, el del concepto del mal); con ellos ya elegidos, los forasteros que
 * tocan (el Barón suma dos, ver ajustar), con los del concepto por delante; luego
 * los aldeanos, cada hueco con su categoría. El Borracho, si sale, no va: en su
 * lugar, el aldeano que cree ser (mejor de información; va en `fuera`).
 */
export class ElectorDeBolsa {
  private readonly conceptos: Conceptos;
  private readonly huecos: HuecosDeBolsa;

  constructor(private readonly piezas: PiezasDeBolsa) {
    this.conceptos = sortearConceptos(piezas.azar, piezas.personajes.map((p) => p.id));
    this.huecos = new HuecosDeBolsa(piezas, this.conceptos);
  }

  async elegir(): Promise<BolsaElegida> {
    await this.demonios();
    await this.esbirros();
    const ajustado = this.ajustado();
    const sinForastero = await this.forasteros(ajustado.forasteros ?? 0);
    const fuera = this.huecos.elegidos.filter((p) => this.noVa(p));
    const categorias = await this.aldeanos((ajustado.aldeanos ?? 0) + sinForastero);
    const creeSer = await this.loQueCreenSer(fuera);
    return { personajes: this.enLaBolsa(), fuera: fuera.map((p) => ({ personaje: p.id, creeSer: creeSer.get(p.id) ?? null })), conceptos: this.conceptos, categorias };
  }

  private enLaBolsa(): string[] {
    return this.huecos.elegidos.filter((p) => !this.noVa(p)).map((p) => p.id);
  }

  private noVa(p: PersonajeDeGuion): boolean {
    return this.piezas.reglas.noVa(p.id);
  }

  /** Lo que toca con los ya elegidos (con el Kazali, ningún esbirro; el Barón suma dos forasteros). */
  private ajustado() {
    return this.piezas.reglas.ajustar(this.piezas.distribucion, this.huecos.ids());
  }

  private async demonios(): Promise<void> {
    const n = this.piezas.distribucion.demonios ?? 0;
    for (let i = 0; i < n; i++) await this.huecos.elegir(`el demonio (${i + 1} de ${n})`, { tipo: 'demon' }, this.huecos.oDeTipo([], 'demon'));
  }

  /** Con el demonio elegido, los esbirros que van: el primero, el del concepto del mal (si lo tiene el guion). */
  private async esbirros(): Promise<void> {
    const n = this.ajustado().esbirros ?? 0;
    const { esbirro } = CONCEPTOS_MAL[this.conceptos.mal];
    for (let i = 0; i < n; i++) {
      const delConcepto = i === 0 ? this.huecos.libres((p) => p.id === esbirro) : [];
      await this.huecos.elegir(`un esbirro (${i + 1} de ${n})`, { tipo: 'minion' }, this.huecos.oDeTipo(delConcepto, 'minion'));
    }
  }

  /** Los forasteros, con los del concepto del mal por delante. Devuelve los que no tiene el guion. */
  private async forasteros(n: number): Promise<number> {
    const preferidos = CONCEPTOS_MAL[this.conceptos.mal].forasteros;
    let sinForastero = 0;
    for (let i = 0; i < n; i++) {
      const forastero = await this.huecos.elegir(`un forastero (${i + 1} de ${n})`, { tipo: 'outsider' }, this.huecos.oDeTipo([], 'outsider'), preferidos);
      if (!forastero) sinForastero++;
    }
    return sinForastero;
  }

  /** Los aldeanos (y uno más por cada forastero que no tenga el guion), cada uno de su categoría. */
  private async aldeanos(n: number): Promise<CategoriaAldeano[]> {
    const categorias = categoriasDeHuecos(n, this.favorecida(), this.piezas.azar);
    for (let i = 0; i < n; i++) {
      categorias[i] = this.categoriaConHueco(categorias[i]);
      const nombre = NOMBRE_CATEGORIA[categorias[i]];
      const candidatos = this.huecos.oDeTipo(this.huecos.libres(esDeCategoria(categorias[i])), 'townsfolk');
      await this.huecos.elegir(`un aldeano de ${nombre} (${i + 1} de ${n})`, { tipo: 'townsfolk', categoria: nombre }, candidatos);
    }
    return categorias;
  }

  private favorecida(): CategoriaAldeano {
    return CONCEPTOS_BIEN[this.conceptos.bien].categoria;
  }

  /** Esa categoría o, si ya no queda ninguno de ella, otra que tenga. */
  private categoriaConHueco(categoria: CategoriaAldeano): CategoriaAldeano {
    const conHueco = (Object.keys(CATEGORIAS_ALDEANOS) as CategoriaAldeano[]).filter((c) => this.huecos.libres(esDeCategoria(c)).length);
    if (conHueco.includes(categoria) || !conHueco.length) return categoria;
    return otraCategoria(conHueco, this.favorecida(), this.piezas.azar);
  }

  /** Lo que cree ser el Borracho: un aldeano más (su ficha va en la bolsa; el de verdad, no), mejor de información. */
  private async loQueCreenSer(fuera: PersonajeDeGuion[]): Promise<Map<string, string>> {
    const creeSer = new Map<string, string>();
    for (const f of fuera) {
      const deInformacion = this.huecos.libres((p) => CATEGORIAS_INFORMACION.some((c) => esDeCategoria(c)(p)));
      const hueco = { tipo: 'townsfolk', categoria: 'lo que cree ser' };
      const aldeano = await this.huecos.elegir(`lo que cree ser el ${f.nombre}: un aldeano que no está en juego`, hueco, this.huecos.oDeTipo(deInformacion, 'townsfolk'));
      if (aldeano) creeSer.set(f.id, aldeano.id);
    }
    return creeSer;
  }
}
