/** Lo que dice el narrador virtual al revelar cada ficha: quién era, lo que hizo cada noche y cómo murió. */

/** Lo que el narrador dio a alguien, ya en palabras («un 1», «un sí»…), y si era mentira. */
export interface InfoRevelada {
  que: string;
  falsa: boolean;
}

/** Lo que hizo alguien una noche, ya en palabras. */
export interface NocheRevelada {
  noche: number;
  /** Cada elección («a Ana», «a Ana y a Bea»). */
  eligio: string[];
  infos: InfoRevelada[];
  /** Estaba envenenado (lo que eligió no hizo nada; lo que recibió, quizá mentira). */
  envenenado: boolean;
}

/** Cómo y cuándo murió alguien (el número del día o de la noche). */
export interface MuerteRevelada {
  momento: 'dia' | 'noche';
  numero: number;
  causa: 'ejecucion' | 'exterminador' | 'demonio' | 'suicidio' | 'otra';
}

/** Lo que se cuenta de alguien al revelar su ficha. */
export interface Revelacion {
  nombre: string;
  /** Quien es de verdad (su nombre), o null si no tiene personaje. */
  personaje: string | null;
  /** El personaje que creía ser (el Borracho), o null. */
  creia: string | null;
  /** El que tenía antes de pasar a ser el que es (la Mujer Escarlata que pasa a ser el Imp), o null. */
  antes: string | null;
  /** Las noches en que eligió o recibió algo. */
  noches: NocheRevelada[];
  muerte: MuerteRevelada | null;
  /** Despertaba cada noche con información y murió antes del final: dejó de recibirla. */
  sinMasInformacion: boolean;
}

const ORDINALES = ['primer', 'segund', 'tercer', 'cuart', 'quint', 'sext', 'séptim', 'octav', 'noven', 'décim'];
/** «el segundo día», «el primer día», «el día 12». */
const elDia = (n: number) => {
  const raiz = ORDINALES[n - 1];
  if (!raiz) return `el día ${n}`;
  return `el ${raiz}${raiz === 'primer' || raiz === 'tercer' ? '' : 'o'} día`;
};
/** «la segunda noche», «la noche 12». */
const laNoche = (n: number) => {
  const raiz = ORDINALES[n - 1];
  if (!raiz) return `la noche ${n}`;
  return `la ${raiz}a noche`;
};

/** «a, b y c». */
const listaConY = (partes: string[]) =>
  partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;

function muerteEnPalabras({ momento, numero, causa }: MuerteRevelada): string {
  const cuando = momento === 'dia' ? elDia(numero) : laNoche(numero);
  if (causa === 'ejecucion') return `murió en la ejecución del${cuando.slice(2)}`;
  if (causa === 'exterminador') return `murió por el disparo del Exterminador ${cuando}`;
  if (causa === 'demonio') return `murió a manos del demonio ${cuando}`;
  if (causa === 'suicidio') return `se quitó la vida ${cuando}`;
  return `murió ${cuando}`;
}

/** Cómo se cuentan las noches de alguien: solo lo que recibió, solo lo que eligió, y si hace falta decir cuándo (con una sola noche, la primera, no). */
interface FormaDeContar {
  soloInfo: boolean;
  soloEleccion: boolean;
  conNoche: boolean;
}

/** Lo de una noche. Lo que recibió envenenado se dice: si era mentira o, si no, que era verdad. */
function tramoDe(n: NocheRevelada, forma: FormaDeContar): string {
  const recibio = listaConY(n.infos.map((i) => `${i.que}${i.falsa ? ' (era mentira)' : ''}`));
  const ambas = [n.eligio.length && `eligió ${listaConY(n.eligio)}`, n.infos.length && `recibió ${recibio}`].filter(Boolean).join(' y ');
  const acciones = forma.soloInfo ? recibio : forma.soloEleccion ? listaConY(n.eligio) : ambas;
  const veneno = !n.envenenado ? '' : n.infos.length && !n.infos.some((i) => i.falsa) ? ' (envenenado, pero era verdad)' : ' (envenenado)';
  return `${acciones}${forma.conNoche ? ` ${laNoche(n.noche)}` : ''}${veneno}`;
}

/**
 * Lo de cada noche: «a Ana la primera noche y a Bea la segunda noche (envenenado)»
 * (solo elecciones, o solo información: el verbo lo pone quien llama) o «eligió a
 * Ana y a Bea y recibió un sí la primera noche, …».
 */
function porNoches(noches: NocheRevelada[]): string | null {
  if (!noches.length) return null;
  const conNoche = noches.length > 1 || noches[0].noche !== 1;
  const forma = { conNoche, soloInfo: noches.every((n) => !n.eligio.length), soloEleccion: noches.every((n) => !n.infos.length) };
  const tramos = noches.map((n) => tramoDe(n, forma));
  if (forma.soloInfo) return `recibió ${listaConY(tramos)}`;
  if (forma.soloEleccion) return `eligió ${listaConY(tramos)}`;
  return tramos.join('; ');
}

/** «Pepe era Chef», «Juan creía que era Bibliotecario, pero en realidad era Borracho», «Eva era Mujer Escarlata y pasó a ser Imp». */
function inicioDe({ nombre, personaje, creia, antes }: Revelacion): string {
  if (!personaje) return nombre;
  if (creia) return `${nombre} creía que era ${creia}, pero en realidad era ${personaje}`;
  return antes ? `${nombre} era ${antes} y pasó a ser ${personaje}` : `${nombre} era ${personaje}`;
}

/**
 * «Pepe era Chef, recibió un 1 y murió en la ejecución del segundo día.»
 * «Ana era Monje, eligió a Bea la segunda noche y a Luis la tercera noche (envenenado).»
 * «Juan creía que era Bibliotecario, pero en realidad era Borracho. Recibió…»
 * «Eva era Mujer Escarlata y pasó a ser Imp, eligió a Luis la tercera noche.»
 */
export function alRevelar(r: Revelacion): string {
  const inicio = inicioDe(r);
  const partes = [porNoches(r.noches), r.muerte && muerteEnPalabras(r.muerte), r.sinMasInformacion && 'ya no recibió más su información'].filter((p): p is string => !!p);
  if (!partes.length) return `${inicio}.`;
  const resto = listaConY(partes);
  return r.creia ? `${inicio}. ${resto[0].toUpperCase()}${resto.slice(1)}.` : `${inicio}, ${resto}.`;
}
