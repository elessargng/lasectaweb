import type { ReactNode } from 'react';
import Calavera from './Calavera';
import { useMarcas } from './marcas';

/** Las texturas de serie de las fichas (las de botc.app, en la skin de serie: ver skins/deSerie.ts). */
const ANVERSO = 'var(--serie-ficha-anverso, none)';
const ANVERSO_VIAJERO = 'var(--serie-ficha-anverso-viajero, none)';
const REVERSO = 'var(--serie-ficha-reverso, none)';
const REVERSO_MUERTA = 'var(--serie-ficha-reverso-muerta, none)';

interface FichaRedondaProps {
  /** Lo que lleva dentro (más adelante, el rol). */
  children?: ReactNode;
  /** Es la ficha de un viajero: su anverso es el dorado. */
  viajero?: boolean;
  /** Jugador muerto: lleva el sudario. */
  muerto?: boolean;
  /** Muerto de noche, por anunciar: el sudario, semitransparente (solo lo ve quien ve el grimorio). */
  muertePendiente?: boolean;
  /** Muerto, ya ha gastado su voto: el círculo azul en el sudario, si se ha elegido así (Preferencias > Interfaz). */
  votoGastado?: boolean;
  /** Lleva la marca de la calavera (nominación). */
  marcado?: boolean;
  /** En una votación: los votos acumulados si votó, null (el aspa) si no; sin definir si aún no le ha tocado. */
  voto?: number | null;
  /** Boca abajo (revelando el grimorio): se ve el reverso. Al cambiar, gira. */
  bocaAbajo?: boolean;
  /**
   * En una nominación: se ve el reverso (la esfera del reloj) como boca abajo,
   * pero con la calavera y los votos encima.
   */
  reloj?: boolean;
  /**
   * Boca abajo, se gira al pasar el ratón o con el foco en el botón que la
   * contiene (con la clase group): el narrador la mira antes de revelarla.
   */
  asomar?: boolean;
}

/**
 * Una ficha redonda del juego, con la textura de las de Blood on the Clocktower
 * (la de botc.app) y relieve. Su diámetro es la variable
 * CSS --sala-ficha (Preferencias > Interfaz).
 *
 * Muerto, lleva el sudario: una banderola negra de dos picos que cae desde las
 * 12 hasta la mitad de la ficha, asomando un poco por arriba. Marcado (en una
 * nominación), lleva una calavera grande en el centro. En una votación, el
 * número de votos que lleva (si votó) o un aspa grande que la tapa (public/aspa.webp).
 *
 * Muerto (ya anunciado), además se ve si le queda el voto, como haya elegido
 * cada uno: al perderlo, un círculo azul con halo en lo alto del sudario. (La
 * otra forma, la vela, va en la plaza, entre la ficha y sus recordatorios: ver Plaza.)
 *
 * Tiene dos caras: boca abajo se ve el reverso (el de botc.app; muerta, el
 * violeta) y al darle la vuelta gira sobre sí misma (sin animación si se pide menos movimiento).
 *
 * Solo visual: quien la use dice para el lector de quién es y si está muerto.
 */
const FichaRedonda = ({ children, viajero = false, muerto = false, muertePendiente = false, votoGastado = false, marcado = false, voto, bocaAbajo = false, reloj = false, asomar = false }: FichaRedondaProps) => {
  const estiloVoto = useMarcas().voto;
  return (
  // span (de bloque) y no div: la ficha puede ir dentro de un botón
  <span className="relative block aspect-square w-[var(--sala-ficha,4.5rem)] [perspective:40rem]">
    <span
      className={`relative block h-full w-full transition-transform duration-700 ease-in-out [transform-style:preserve-3d] motion-reduce:transition-none ${
        bocaAbajo || reloj ? '[transform:rotateY(180deg)]' : ''
      } ${bocaAbajo && asomar ? 'group-hover:[transform:rotateY(0deg)] group-focus-visible:[transform:rotateY(0deg)]' : ''}`}
    >
      {/* Cara: la textura; encima, el marco de la skin y, sobre los dos, el personaje (su icono y su nombre) */}
      <span
        className="absolute inset-0 rounded-full [backface-visibility:hidden]"
        style={{
          // La textura de las fichas (skins/default/ficha/anverso.webp): su círculo llega
          // al borde de la imagen. Debajo, el color del pergamino por si tarda en cargar.
          // Una skin puede poner otra (--skin-ficha-anverso). La de un viajero es la dorada,
          // la suya de la skin o, si la skin solo trae una, esa.
          background: viajero
            ? `var(--skin-ficha-anverso-viajero, var(--skin-ficha-anverso, ${ANVERSO_VIAJERO} center / 100% no-repeat)), #d9b45a`
            : `var(--skin-ficha-anverso, ${ANVERSO} center / 100% no-repeat), #d8c59c`,
          // Solo la sombra sobre la plaza: el relieve ya lo trae la textura
          boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
        }}
      />
      {/* El marco que pone una skin (--skin-ficha-marco), sobre la textura y debajo del personaje: gira con la cara */}
      <span className="sala-ficha-marco [backface-visibility:hidden]" />
      <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full [backface-visibility:hidden]">{children}</span>
      {/* Reverso (los de botc.app, copias en skins/default/ficha): la esfera del reloj o, si
          está muerta, el mármol violeta (reverso-muerta.webp) */}
      <span
        className="absolute inset-0 rounded-full [backface-visibility:hidden] [transform:rotateY(180deg)]"
        style={{
          background: muerto
            ? `var(--skin-ficha-reverso-muerta, ${REVERSO_MUERTA} center / 100% no-repeat), #4a4170`
            : `var(--skin-ficha-reverso, ${REVERSO} center / 100% no-repeat), #d9cfb4`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
        }}
      />
    </span>
    {(muerto || muertePendiente) && (
      // Sudario (el de botc.app, copia en skins/default/ficha/sudario.webp): de un poco
      // por encima de la ficha (-6%) hasta su mitad (50%), con su proporción.
      // Semitransparente si la muerte (de la noche) aún no se ha anunciado
      <span
        className={`absolute left-1/2 top-[-6%] block aspect-[143/200] h-[56%] -translate-x-1/2 ${muerto ? '' : 'opacity-45'}`}
      >
        <span className="sala-sudario block h-full w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]" />
        {muerto && votoGastado && estiloVoto === 'sudario' && (
          // Sin voto: un círculo azul en lo alto del sudario, con un halo de luz alrededor
          <span className="sala-voto-perdido absolute left-1/2 top-[28%] block aspect-square w-[58%] rounded-full" />
        )}
      </span>
    )}
    {marcado && !bocaAbajo && (
      // La calavera, en el estilo que haya elegido cada uno (Preferencias > Interfaz),
      // centrada y grande, algo transparente: se lee encima del personaje sin taparlo
      <Calavera className="absolute left-1/2 top-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2 opacity-60 drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]" />
    )}
    {voto === null && !bocaAbajo && (
      // No vota: un aspa grande que tapa la ficha (lo dice la descripción de la ficha: «no vota»)
      <img
        src="/aspa.webp"
        alt=""
        className="pointer-events-none absolute left-1/2 top-1/2 w-[65%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]"
      />
    )}
    {typeof voto === 'number' && !bocaAbajo && (
      // El voto, grande en el centro: el número de votos que lleva la votación
      <span className="absolute inset-0 flex items-center justify-center font-teutonic1 leading-none text-[#2b1d0e] drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] text-[calc(var(--sala-ficha,4.5rem)*0.55)]">
        {voto}
      </span>
    )}
  </span>
  );
};

export default FichaRedonda;
