import type { CSSProperties } from 'react';
import FichaRedonda from './FichaRedonda';
import PersonajeEnFicha from './PersonajeEnFicha';
import type { PersonajeMostrado } from './guiones';
import type { Alineamiento, Jugador } from './useSala';

/**
 * La ficha de quien está en la conversación privada, bajo su cámara: el
 * personaje que ve en ella quien mira, y si está muerto. Solo visual: quien la usa
 * dice el personaje con el nombre.
 */
const FichaEnConversacion = ({
  jugador,
  ficha,
  pequena,
}: {
  jugador: Jugador;
  ficha: { personaje: PersonajeMostrado; alineamiento: Alineamiento | null };
  pequena: boolean;
}) => (
  <span aria-hidden="true" className="block" style={{ '--sala-ficha': pequena ? '2.75rem' : '4.5rem' } as CSSProperties}>
    <FichaRedonda viajero={ficha.personaje.tipo === 'traveller'} muerto={jugador.muerto} muertePendiente={jugador.muertePendiente} votoGastado={jugador.votoGastado}>
      <PersonajeEnFicha personaje={ficha.personaje} alineamiento={ficha.alineamiento} />
    </FichaRedonda>
  </span>
);

export default FichaEnConversacion;
