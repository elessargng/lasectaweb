import PeticionesAlNarrador from './PeticionesAlNarrador';
import type { AccionesParticipantes, EstadoSala, Participante } from './useSala';

interface AccesoGrimorioProps {
  estado: EstadoSala;
  yo: Participante;
  /** Responde a quien pide ver el grimorio (ver AccionesParticipantes). */
  responderAcceso: AccionesParticipantes['accesoGrimorio'];
  onError: (mensaje: string) => void;
}

/**
 * Debajo de los narradores, para ellos: quién pide ver el grimorio, con Aceptar
 * y Rechazar. Si no lo pide nadie, no sale. (Quién lo tiene se ve en la lista de
 * participantes, con un libro.)
 */
const AccesoGrimorio = ({ estado, yo, responderAcceso, onError }: AccesoGrimorioProps) => {
  if (yo.rol !== 'narrador') return null;
  return (
    <PeticionesAlNarrador
      id="sala-acceso-grimorio"
      titulo="Grimorio"
      piden={estado.participantes.filter((p) => p.rol === 'visitante' && p.accesoGrimorio === 'solicitado')}
      frase="pide ver el grimorio."
      yo={yo}
      responder={responderAcceso}
      onError={onError}
    />
  );
};

export default AccesoGrimorio;
