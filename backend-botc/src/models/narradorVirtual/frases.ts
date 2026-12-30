import { alRevelar } from './frasesAlRevelar';

export type { InfoRevelada, MuerteRevelada, NocheRevelada, Revelacion } from './frasesAlRevelar';

/** Lo que dice el narrador virtual (en voz alta y escrito junto a su cuadro). */

/** «Ana», «Ana y a Bea», «Ana, a Bea y a Carla» (detrás de «salvo a…»). */
const listaConA = (nombres: string[]) => {
  const conA = nombres.map((n, i) => (i === 0 ? n : `a ${n}`));
  return conA.length <= 1 ? (conA[0] ?? '') : `${conA.slice(0, -1).join(', ')} y ${conA[conA.length - 1]}`;
};

/** «medio minuto», «1 minuto», «3 minutos y medio» (en medios minutos; lo que sobra, se redondea). */
const tiempo = (segundos: number) => {
  const medios = Math.max(1, Math.round(segundos / 30));
  const minutos = Math.floor(medios / 2);
  const medio = medios % 2 === 1;
  if (minutos === 0) return 'medio minuto';
  return `${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}${medio ? ' y medio' : ''}`;
};

/** Los saludos al llegar a la sala: se elige uno al azar. */
const SALUDOS = [
  'Buenas noches, forasteros. Sentaos, que esta noche alguien no verá el amanecer.',
  'Bienvenidos a Ravenswood Bluff. Coged sitio en la plaza, que el demonio no espera.',
  'Hola a todos, seré vuestro narrador. Sentaos y que nadie se fíe de nadie.',
  'Saludos, vecinos. Cuando estéis todos sentados, empezamos.',
  'Buenas noches. Ocupad vuestros asientos, la ciudad tiene un problema y vosotros sois la solución.',
  'Ya estoy aquí. Sentaos tranquilos, que de momento no muerde nadie.',
] as const;

/** Lo que dice al acabar de revelar el grimorio, según quién gane: la primera, la favorita. */
const GANA = {
  bueno: [
    'Felicidades al equipo de los buenos.',
    'Felicidades al equipo de los buenos: Ravenswood Bluff está a salvo.',
    '¡Ganan los buenos! El demonio ya no volverá a molestar a la ciudad.',
    'Enhorabuena al equipo de los buenos, habéis salvado la ciudad.',
    'La luz se impone esta vez: felicidades a los buenos.',
  ],
  malvado: [
    'Felicidades al equipo de los malos.',
    'Felicidades al equipo de los malos: Ravenswood Bluff ya es vuestra.',
    '¡Ganan los malos! La ciudad cae en manos del demonio.',
    'Enhorabuena al equipo de los malos, os habéis salido con la vuestra.',
    'La oscuridad se impone esta vez: felicidades a los malos.',
  ],
} as const;

/**
 * Lo que se tarda en decir cada letra (ms), para esperar a que acabe una frase: lo
 * que tarda la voz del navegador en español, más o menos (si se queda corto, la
 * siguiente no la corta: la voz las encola).
 */
const POR_LETRA_MS = 60;

/** La pausa con suspense entre una parte y otra de lo que dice (al ejecutar, al disparar…) (ms): breve, sin que se haga larga. */
export const PAUSA_MS = 600;

/** Lo que se tarda en decir una frase (ms), más o menos. */
export const duracionFrase = (frase: string): number => frase.length * POR_LETRA_MS;

export const FRASES = {
  /** Al añadirlo a la sala; `azar` da un número en [0, 1). */
  saludo: (azar: () => number) => SALUDOS[Math.min(SALUDOS.length - 1, Math.floor(azar() * SALUDOS.length))],
  primeraNoche: () => 'Noche uno, nos vamos a dormir.',
  /** El primer día: lo que duran los privados. */
  primerDia: (segundos: number) =>
    `Buenos días plaza, hay un demonio entre vosotros que me ha matado durante la noche, encontradlo y ejecutadlo, tenéis ${tiempo(segundos)}.`,
  /** Los demás días: quién ha muerto esta noche. */
  buenosDias: (muertos: string[]) =>
    muertos.length === 0
      ? 'Buenos días a todo el mundo, nadie nos ha dejado esta noche.'
      : `Buenos días a todo el mundo salvo a ${listaConA(muertos)}, que ${muertos.length === 1 ? 'nos ha dejado' : 'nos han dejado'}.`,
  nomina: (quien: string, aQuien: string) => `${quien} nomina a ${aQuien}, acusación ${quien}.`,
  /** El nominador pasa la palabra al nominado. */
  defensa: (quien: string) => `Defensa ${quien}.`,
  /** Los votos para marcar; con una marca ya puesta, cuántos empatarían con ella. */
  votosNecesarios: (votos: number, aQuien: string, hayMarca: boolean) =>
    `Hacen falta ${votos} votos para marcar a ${aQuien}${hayMarca ? `, ${votos - 1} votos empatarían la votación anterior` : ''}.`,
  /** La votación llega a los votos y supera la marca. */
  marcado: (quien: string) => `${quien} queda marcado.`,
  /** Se acaba el día, en dos partes con una pausa: «Pepe es ejecutada y muere…» y, después, `trasEjecucion`. */
  ejecutado: (quien: string) => `${quien} es ejecutada y muere…`,
  /** Quien nomina a la Virgen es ejecutado al momento. */
  virgen: (quien: string, aQuien: string) => `${quien} nomina a ${aQuien} y es ejecutada…`,
  nadieEjecutado: () => 'Nadie es ejecutado…',
  /** Lo que sigue a la pausa: a la noche o, si se acaba la partida, al grimorio. */
  trasEjecucion: (final: boolean) => (final ? 'Y revelamos el grimorio.' : 'Y nos vamos a la noche.'),
  /** Alguien se declara Exterminador y dispara (luego, tras una pausa, si muere y si sigue la partida). */
  disparo: (quien: string, aQuien: string) => `${quien} se declara exterminador y dispara a ${aQuien} y…`,
  muere: (quien: string) => `${quien} muere.`,
  /** Un muerto se declara Patoso y elige a un vivo (luego, tras una pausa, si sigue la partida). */
  patoso: (quien: string, aQuien: string) => `${quien} se declara patoso y elige a ${aQuien} y…`,
  partidaContinua: () => 'La partida continúa.',
  revelamos: () => 'Revelamos el grimorio.',
  /** Al acabar de revelar: quién gana (una de varias, la primera más a menudo); `azar` da un número en [0, 1). */
  gana: (ganador: 'bueno' | 'malvado', azar: () => number) => {
    const frases = GANA[ganador];
    return azar() < 0.4 ? frases[0] : frases[1 + Math.min(frases.length - 2, Math.floor(azar() * (frases.length - 1)))];
  },
  /** Al revelar cada ficha: quién era, lo que recibió y cómo murió. */
  alRevelar,
  /** Jarvis no consigue hablar con su modelo y deja la partida a «Tonto y tú». */
  jarvisSeVa: () => 'Jarvis tiene que irse; os dejo con Tonto y tú, que seguirá la partida.',
  violinista: () => 'Sale el Violinista: el demonio elige en secreto a un jugador bueno y luego todos señaláis a uno de los dos.',
} as const;
