import { DECLARACIONES_DIA } from '../../personajes';
import type { SalaDeJuego } from '../../SalaDeJuego';
import type { Participante } from '../Participantes';
import { PERMISOS as BOLSA, USOS_BOLSA } from './bolsa';
import { PERMISOS as DIA, USOS_DIA } from './dia';
import { PERMISOS as FAROLES, USOS_FAROLES } from './faroles';
import { PERMISOS as FASE, USOS_FASE } from './fase';
import { PERMISOS as GRIMORIO, USOS_GRIMORIO } from './grimorio';
import { PERMISOS as NARRADOR_VIRTUAL, USOS_NARRADOR_VIRTUAL, usoDeDeclarar } from './narradorVirtual';
import { PERMISOS as NOCHE, USOS_NOCHE } from './noche';
import { PERMISOS as PARTICIPANTES, USOS_PARTICIPANTES } from './participantes';
import type { Permiso } from './permiso';
import { PERMISOS as PREPARACION, USOS_PREPARACION } from './preparacion';
import { PERMISOS as RELOJ, USOS_RELOJ } from './reloj';
import { PERMISOS as REVELACION, USOS_REVELACION } from './revelacion';
import { PERMISOS as SENALAMIENTO, USOS_SENALAMIENTO } from './senalamiento';

/** Los permisos de todos los usos de la sala (los de cada parte, en su archivo de esta carpeta). */
export const PERMISOS_DE_LA_SALA: Record<string, Permiso> = {
  ...PARTICIPANTES, ...BOLSA, ...RELOJ, ...REVELACION, ...SENALAMIENTO, ...FAROLES,
  ...FASE, ...NOCHE, ...DIA, ...PREPARACION, ...GRIMORIO, ...NARRADOR_VIRTUAL,
};

/** Los usos que se le enseñan a cada uno para pintar sus botones, parte a parte (las declaraciones del día, con el narrador virtual). */
const USOS_QUE_SE_ENSENAN: readonly string[] = [
  ...USOS_PARTICIPANTES, ...USOS_BOLSA, ...USOS_RELOJ, ...USOS_REVELACION, ...USOS_SENALAMIENTO, ...USOS_FAROLES,
  ...USOS_FASE, ...USOS_NOCHE, ...USOS_DIA, ...USOS_PREPARACION, ...USOS_GRIMORIO,
  ...USOS_NARRADOR_VIRTUAL, ...DECLARACIONES_DIA.map((d) => usoDeDeclarar(d.id)),
];

/** Lo que alguien puede pedir ahora en la sala (para que el cliente pinte sus botones). */
export function accionesPermitidas(juego: SalaDeJuego, yo: Participante): string[] {
  return USOS_QUE_SE_ENSENAN.filter((uso) => PERMISOS_DE_LA_SALA[uso](juego, yo) === null);
}
