import { asientoEnFrase, enumerarFrases, fraseDeMensaje, type Envio, type Frase } from './despertar';
import { textoRecordatorio } from './fichas';
import type { PersonajeMostrado } from './guiones';
import type { AvisoHabilidad, EnvioDespertar, SalaDto, HabilidadNocheDto, OpcionDespertar, Registro } from './useSala';

/**
 * El despertar guiado del orden de noche (ver tiposApi/dto/despertar/HabilidadNocheDto):
 * cómo se dice cada cosa que avisa el servidor. Los nombres de los personajes y
 * de los recordatorios, en el idioma elegido.
 */
export interface ContextoHabilidades {
  estado: SalaDto;
  porId: Map<string, PersonajeMostrado>;
  /** La posición de un recordatorio (por su texto en el original) entre los de su personaje, o -1. */
  indiceRecordatorio: (personaje: string, texto: string) => number;
}

const COMO: Record<Registro, string> = {
  bueno: 'bueno',
  malvado: 'malvado',
  demonio: 'el demonio',
  noDemonio: 'no demonio',
  esbirro: 'un esbirro',
  noEsbirro: 'no esbirro',
  niDemonioNiEsbirro: 'ni demonio ni esbirro',
};

/** Las filas fijas del orden de noche con despertar guiado (no son personajes). */
const FILAS_FIJAS: Record<string, string> = { esbirros: 'Esbirros', demonios: 'Demonios' };

/** El nombre de una fila del despertar guiado: el de su personaje, o «Esbirros» y «Demonios». */
export const nombreHabilidad = (porId: Map<string, PersonajeMostrado>, id: string) => FILAS_FIJAS[id] ?? porId.get(id)?.nombre.texto ?? id;

/** Despierta a varios a la vez (los esbirros, el demonio): no se dice lo que se manda a cada uno. */
export const esFilaFija = (id: string) => id in FILAS_FIJAS;

const nombrePersonaje = (c: ContextoHabilidades, id: string | null | undefined) => (id ? (c.porId.get(id)?.nombre.texto ?? id) : '');

/** «Asiento 3 (Bea), Reclusa»: el asiento y su personaje (el de su ficha). */
const asientoConPersonaje = (c: ContextoHabilidades, jugadorId: string): Frase => {
  const personaje = c.estado.plaza.find((a) => a.id === jugadorId)?.personaje;
  const asiento = asientoEnFrase(c.estado, jugadorId);
  return personaje ? [asiento, `, ${nombrePersonaje(c, personaje)}`] : [asiento];
};

/** Un aviso del despertar guiado, en una frase (ver Frase). */
export function describirAviso(c: ContextoHabilidades, aviso: AvisoHabilidad): Frase {
  const frase = fraseDeAviso(c, aviso);
  return typeof frase === 'string' ? [frase] : frase;
}

function fraseDeAviso(c: ContextoHabilidades, aviso: AvisoHabilidad): Frase | string {
  switch (aviso.tipo) {
    case 'faltaRecordatorio': {
      const personaje = c.porId.get(aviso.personaje);
      const indice = c.indiceRecordatorio(aviso.personaje, aviso.texto);
      const texto = textoRecordatorio({ id: '', personaje: aviso.personaje, indice, texto: aviso.texto }, personaje).texto;
      return `Falta el recordatorio «${texto}» de ${nombrePersonaje(c, aviso.personaje)}.`;
    }
    case 'envenenado':
      return 'Está envenenado.';
    case 'borracho':
      return 'Es el Borracho.';
    case 'muerto':
      return 'Está muerto.';
    case 'noMuere':
      return 'No muere esta noche.';
    case 'sinEfecto':
      return 'Como está droison, se le ha contestado sin poner el recordatorio.';
    case 'registro':
      return [...asientoConPersonaje(c, aviso.jugador), ', puede registrar como otra cosa.'];
    case 'protegido':
      return [...asientoConPersonaje(c, aviso.jugador), ', está protegido: no muere.'];
    case 'desenlaces': {
      const maneras = aviso.desenlaces.map((d): Frase => (d.muere ? ['muere ', asientoEnFrase(c.estado, d.muere)] : ['no muere nadie']));
      return ['Ha elegido a ', ...asientoConPersonaje(c, aviso.jugador), '; puede acabar así: ', ...enumerarFrases(maneras), '. Decide tú y ponlo en el grimorio.'];
    }
    case 'elegido':
      return ['Ha elegido a ', ...enumerarFrases(aviso.jugadores.map((id) => [asientoEnFrase(c.estado, id)])), '.'];
    case 'pocosJugadores':
      return 'Hay menos de 7 jugadores: no se despiertan.';
    case 'faltanFaroles':
      return 'Faltan los 3 faroles del demonio.';
  }
}

/** Una respuesta posible: lo que se manda y, si sale de cómo registra alguien, cómo («si Asiento 3 (Bea) registra como malvado»; vacía si no). */
export function describirOpcion(c: ContextoHabilidades, opcion: OpcionDespertar): { mensaje: Frase; registros: Frase } {
  const registros = opcion.registros.map((r): Frase => [asientoEnFrase(c.estado, r.jugador), ` registra como ${COMO[r.como]}`]);
  return {
    mensaje: fraseDeMensaje(opcion.envio, c.estado, c.porId),
    registros: registros.length ? ['Si ', ...enumerarFrases(registros), '.'] : [],
  };
}

/** Lo que manda el servidor, como lo que se elige al mandar algo (sin lo que no lleva). */
export const aEnvio = (e: EnvioDespertar): Envio => ({
  ...(e.ficha ? { ficha: e.ficha } : {}),
  ...(e.tarjeta ? { tarjeta: e.tarjeta } : {}),
  ...(e.jugadores.length ? { jugadores: e.jugadores } : {}),
  ...(e.personajes.length ? { personajes: e.personajes } : {}),
  ...(e.texto ? { texto: e.texto } : {}),
  ...(e.alineamiento ? { alineamiento: e.alineamiento } : {}),
});

/** Lo que pone en la fila del orden de noche, según cómo está. */
export const ESTADO_HABILIDAD: Record<HabilidadNocheDto['estado'], string> = {
  listo: 'Listo',
  falta: 'Falta algo',
  revisar: 'Para revisar',
  esperando: 'Esperando su elección',
  hecho: 'Hecho',
};
