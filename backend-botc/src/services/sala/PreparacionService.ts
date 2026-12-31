import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { cargarGuion, type PeticionGuion } from './cargaGuion';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { ServicioGuiones } from './puertos';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { type UsoPreparacion, PERMISOS } from '../../models/sala/usos/preparacion';
import type { CambiosAjustesDto } from '../../dto/sala/CambiosAjustesDto';

/**
 * Los casos de uso de la preparación de la partida: los ajustes, el guion, los NPCs
 * (y lo suyo: el Bootlegger, el Storm Catcher, el silencio), los privados y repartir
 * y entregar los personajes (la bolsa: ver BolsaService; el fondo y la skin: ver
 * AspectoSalaService). Las reglas están en la partida (models/partida/Partida,
 * Configuracion, Npcs). Si cambia, avisa para que la sala se mande a todos.
 */
export class PreparacionService {
  private readonly usos: UsosSala<UsoPreparacion>;
  private readonly juego: SalaDeJuego;
  private readonly guiones: ServicioGuiones;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaCompartida) {
    this.juego = sala.juego;
    this.guiones = sala.deps.guiones;
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Los ajustes de la partida (Preferencias > Partida). La cuenta atrás no se configura: siempre es de 3 a 0. */
  configurar(yoId: string, cambios: CambiosAjustesDto): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:configurar', () => this.juego.partida.preparativos.configurar(cambios));
  }

  /** Abre o cierra las conversaciones privadas (al cerrarlas se terminan). */
  privados(yoId: string, abiertos: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:privados', () => {
      this.juego.partida.configuracion.permitirPrivados(abiertos);
      return null;
    });
  }

  /** Carga un guion en la sala: uno por defecto o uno importado de un JSON (lo interpreta y resuelve ResolutorGuiones). */
  async guion(yoId: string, peticion: PeticionGuion): Promise<ResultadoUso> {
    const poner = (guion: GuionResueltoDto) => this.usos.paso(yoId, 'preparacion:guion', () => this.juego.partida.preparativos.cambiarGuion(guion));
    return this.usos.hacerAsincrono(yoId, 'preparacion:guion', () => cargarGuion(this.guiones, peticion, poner));
  }

  /** Pone en juego un NPC (un legendario o un lórico), o lo quita si ya estaba. Lo ven todos. */
  npc(yoId: string, personajeId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:npc', () => this.juego.partida.preparativos.alternarNpc(personajeId));
  }

  /** Las reglas del Bootlegger (una por elemento); null vuelve a las del guion. */
  bootlegger(yoId: string, reglas: readonly string[] | null): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:bootlegger', () => {
      this.juego.partida.npcs.escribirBootlegger(reglas);
      return null;
    });
  }

  /** El personaje bueno que nombra el Storm Catcher, o null. */
  stormcatcher(yoId: string, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:stormcatcher', () => this.juego.partida.preparativos.nombrarStormcatcher(personajeId));
  }

  /** Pide silencio a todos (o lo levanta): los jugadores no pueden emitir su micrófono. */
  silencio(yoId: string, activo: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:silencio', () => {
      this.juego.partida.npcs.pedirSilencio(activo);
      return null;
    });
  }

  /** Reparte al azar los personajes de la bolsa entre los asientos que no llevan viajero. */
  asignarPersonajes(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:asignarPersonajes', () => this.juego.partida.preparativos.repartirPersonajes());
  }

  /** Con el Gardener: entrega a los jugadores los personajes ya repartidos (como estén ahora en las fichas). */
  entregarFichas(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:entregarFichas', () => {
      this.juego.partida.entregas.entregarFichas();
      return null;
    });
  }
}
