import { ScrollText } from 'lucide-react';
import { useState } from 'react';
import DialogoConfirmar from './DialogoConfirmar';
import DialogoRevelar from './DialogoRevelar';
import DialogoReloj from './DialogoReloj';
import DialogoSenalamiento from './DialogoSenalamiento';
import DialogoElegirParticipante from './DialogoElegirParticipante';
import MenuDesplegable, { type OpcionMenu } from './MenuDesplegable';
import { botonIcono } from './estilos';
import { ID_MENU_NARRADOR } from './ids';
import type { Atajo } from './atajos';
import type { AccionesFase, AccionesParticipantes, AccionesReloj, AccionesRevelacion, AccionesSenalamiento, EstadoSala, Participante, ResultadoAccion } from './useSala';

interface MenuNarradorProps {
  estado: EstadoSala;
  /** Pide una acción a la sala (ver `useSala`). */
  /** Lo que el narrador hace con quién está en la sala (ver AccionesParticipantes). */
  participantes: AccionesParticipantes;
  /** Activa o desactiva la edición de asientos (botones en el centro de la plaza). */
  onAsientos: () => void;
  /** El diálogo de revelar el grimorio, abierto (también se abre con su tecla, desde fuera del menú). */
  revelando: boolean;
  onRevelando: (abierto: boolean) => void;
  /** Revela el grimorio (ver AccionesRevelacion). */
  revelarGrimorio: AccionesRevelacion['empezar'];
  /** Pide que se señale (ver AccionesSenalamiento). */
  empezarSenalamiento: AccionesSenalamiento['empezar'];
  /** Anochecer, amanecer y limpiar el grimorio (ver AccionesFase). */
  fase: Pick<AccionesFase, 'irANoche' | 'amanecer' | 'limpiarGrimorio'>;
  /** Teclas de cambiar de fase (noche/amanecer) y de revelar el grimorio (se ven al lado). */
  atajoFase?: Atajo;
  atajoRevelar?: Atajo;
  /** Tecla de sonar el gong (se ve al lado). */
  atajoGong?: Atajo;
  /** El diálogo del reloj, abierto (también se abre con su tecla, desde fuera del menú). */
  poniendoReloj: boolean;
  onPoniendoReloj: (abierto: boolean) => void;
  /** Pone el reloj (ver AccionesReloj). */
  ponerReloj: AccionesReloj['poner'];
  /** Suena el gong (también con su tecla, desde fuera del menú). */
  onSonarGong: () => void;
  atajoReloj?: Atajo;
  /** Confirmación para el lector al poner el reloj. */
  onRelojPuesto: (texto: string) => void;
}

/** Opciones del menú que abren el diálogo para elegir a alguien; la clave es la acción del servidor. */
const ELEGIR: Record<
  string,
  {
    etiqueta: string;
    titulo: string;
    confirmar: string;
    sinCandidatos: string;
    candidatos: (e: EstadoSala) => Participante[];
    detalle?: (e: EstadoSala, p: Participante) => string;
    /** Lo que se hace con quien se elige. */
    hacer: (participantes: AccionesParticipantes, participanteId: string) => Promise<ResultadoAccion>;
  }
> = {
  'sala:nombrarNarrador': {
    etiqueta: 'Añadir narrador',
    titulo: 'Añadir narrador',
    confirmar: 'Nombrar narrador',
    sinCandidatos: 'No hay nadie más en la sala a quien nombrar.',
    candidatos: (e) => e.participantes.filter((p) => p.rol !== 'narrador'),
    hacer: (participantes, id) => participantes.nombrarNarrador(id),
  },
  'sala:quitarNarrador': {
    etiqueta: 'Expulsar narrador',
    titulo: 'Expulsar narrador',
    confirmar: 'Quitarle el papel de narrador',
    sinCandidatos: 'No hay otro narrador.',
    candidatos: (e) => e.participantes.filter((p) => p.rol === 'narrador' && p.id !== e.yo),
    hacer: (participantes, id) => participantes.quitarNarrador(id),
  },
  'sala:expulsar': {
    etiqueta: 'Expulsar jugador',
    titulo: 'Expulsar de la sala',
    confirmar: 'Expulsar de la sala',
    sinCandidatos: 'No hay nadie a quien expulsar.',
    candidatos: (e) => e.participantes.filter((p) => p.rol !== 'narrador'),
    detalle: (e, p) => {
      const asiento = e.plaza.findIndex((a) => a.participanteId === p.id);
      return asiento >= 0 ? `asiento ${asiento + 1}` : 'visitante';
    },
    hacer: (participantes, id) => participantes.expulsar(id),
  },
  'sala:levantarJugador': {
    etiqueta: 'Levantar jugador',
    titulo: 'Levantar jugador',
    confirmar: 'Levantarlo del asiento',
    sinCandidatos: 'No hay nadie sentado.',
    candidatos: (e) => e.participantes.filter((p) => p.rol === 'jugador'),
    detalle: (e, p) => `asiento ${e.plaza.findIndex((a) => a.participanteId === p.id) + 1}`,
    hacer: (participantes, id) => participantes.levantarJugador(id),
  },
};

/**
 * En la cabecera: botón con icono (un papiro) con las opciones del narrador.
 * Cada opción es una acción del servidor y solo sale si `estado.acciones` la
 * permite; si no queda ninguna (no narras), el botón no sale.
 */
const MenuNarrador = ({
  estado,
  participantes,
  onAsientos,
  revelando,
  onRevelando,
  revelarGrimorio,
  empezarSenalamiento,
  fase,
  atajoFase,
  atajoRevelar,
  atajoGong,
  poniendoReloj,
  onPoniendoReloj,
  ponerReloj,
  onSonarGong,
  atajoReloj,
  onRelojPuesto,
}: MenuNarradorProps) => {
  // Acción de ELEGIR cuyo diálogo está abierto.
  const [eligiendo, setEligiendo] = useState<string | null>(null);
  const [limpiando, setLimpiando] = useState(false);
  const [senalando, setSenalando] = useState(false);
  const puede = (accion: string) => estado.acciones.includes(accion);

  // id = acción del servidor que la respalda.
  const opciones: OpcionMenu[] = [
    { id: 'sala:asientos', etiqueta: 'Asientos', elegir: onAsientos },
    // Noche y día: solo sale el que toca
    { id: 'fase:noche', etiqueta: 'Ir a la noche', atajo: atajoFase, elegir: () => void fase.irANoche() },
    { id: 'fase:amanecer', etiqueta: 'Amanece', atajo: atajoFase, elegir: () => void fase.amanecer() },
    { id: 'reloj:sonarGong', etiqueta: 'Sonar gong', atajo: atajoGong, elegir: onSonarGong },
    { id: 'senalamiento:empezar', etiqueta: 'Señalar', abreDialogo: true, elegir: () => setSenalando(true) },
    { id: 'reloj:poner', etiqueta: 'Reloj', atajo: atajoReloj, abreDialogo: true, elegir: () => onPoniendoReloj(true) },
    { id: 'revelacion:empezar', etiqueta: 'Revelar grimorio', atajo: atajoRevelar, abreDialogo: true, elegir: () => onRevelando(true) },
    { id: 'fase:limpiarGrimorio', etiqueta: 'Limpiar grimorio', abreDialogo: true, elegir: () => setLimpiando(true) },
    ...Object.entries(ELEGIR).map(([accion, { etiqueta }]) => ({
      id: accion,
      etiqueta,
      abreDialogo: true,
      elegir: () => setEligiendo(accion),
    })),
  ].filter((o) => puede(o.id));

  const dialogo = eligiendo ? ELEGIR[eligiendo] : null;

  return (
    <>
      <MenuDesplegable
        id={ID_MENU_NARRADOR}
        etiqueta="Opciones de narrador"
        ayuda="Opciones de narrador"
        boton={<ScrollText size={22} />}
        botonClassName={botonIcono}
        opciones={opciones}
      />
      {eligiendo && dialogo && (
        <DialogoElegirParticipante
          titulo={dialogo.titulo}
          confirmar={dialogo.confirmar}
          sinCandidatos={dialogo.sinCandidatos}
          candidatos={dialogo.candidatos(estado)}
          detalle={dialogo.detalle && ((p) => dialogo.detalle!(estado, p))}
          onElegir={(participanteId) => dialogo.hacer(participantes, participanteId)}
          onCerrar={() => setEligiendo(null)}
        />
      )}
      {revelando && <DialogoRevelar estado={estado} revelar={revelarGrimorio} onCerrar={() => onRevelando(false)} />}
      {poniendoReloj && <DialogoReloj poner={ponerReloj} onPuesto={onRelojPuesto} onCerrar={() => onPoniendoReloj(false)} />}
      {senalando && <DialogoSenalamiento estado={estado} empezar={empezarSenalamiento} onCerrar={() => setSenalando(false)} />}
      {limpiando && (
        <DialogoConfirmar
          titulo="Limpiar grimorio"
          confirmar="Limpiar grimorio"
          onConfirmar={() => fase.limpiarGrimorio()}
          onCerrar={() => setLimpiando(false)}
        >
          Se borra el registro de votaciones, las fichas vuelven a como estaban al principio y la partida vuelve a la
          preparación. Los jugadores siguen en sus asientos.
        </DialogoConfirmar>
      )}
    </>
  );
};

export default MenuNarrador;
