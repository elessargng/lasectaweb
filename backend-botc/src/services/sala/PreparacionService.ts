import { GuionInvalidoError } from '../../models/catalogo/GuionInvalidoError';
import { leerDataUrl } from '@lasecta/backend-comun/models/imagenes';
import { FONDO_SALA } from '../../models/sala/imagenes';
import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { Guardado, ImagenesSalaModel } from '../../models/sala/ImagenesSalaModel';
import type { ServicioGuiones, ServicioSkins } from './puertos';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_PREPARACION, type UsoPreparacion, type PeticionFondo, PERMISOS } from '../../models/sala/usos/preparacion';
import type { CambiosAjustesDto } from '../../dto/sala/CambiosAjustesDto';
import type { IImagenBibliotecaRepository } from '../../interfaces/repositories/sala/IImagenBibliotecaRepository';

/** Lo que usa la preparación de fuera: los guiones y las imágenes. */
export interface DependenciasPreparacion {
  guiones: ServicioGuiones;
  /** Las imágenes de la Biblioteca (para elegir un fondo de la sala). */
  imagenesBiblioteca: IImagenBibliotecaRepository;
  imagenes: ImagenesSalaModel;
  /** Las skins publicadas; null: no se puede poner ninguna. */
  skins: ServicioSkins | null;
}

/**
 * Los casos de uso de la preparación de la partida: los ajustes, el guion, el fondo,
 * los NPCs (y lo suyo: el Bootlegger, el Storm Catcher, el silencio), los privados
 * y repartir y entregar los personajes (la bolsa: ver BolsaService). Las reglas están
 * en la partida (models/partida/Partida, Configuracion, Npcs). Si cambia, avisa para
 * que la sala se mande a todos.
 */
export class PreparacionService {
  private readonly usos: UsosSala<UsoPreparacion>;

  constructor(
    private readonly juego: SalaDeJuego,
    /** La sala ha cambiado: se manda a todos. */
    alCambiar: () => void,
    private readonly deps: DependenciasPreparacion,
  ) {
    this.usos = new UsosSala(juego, PERMISOS, alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Lo que puede hacer ahora al preparar la partida (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_PREPARACION);
  }

  /** Los ajustes de la partida (Preferencias > Partida). La cuenta atrás no se configura: siempre es de 3 a 0. */
  configurar(yoId: string, cambios: CambiosAjustesDto): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:configurar', () => this.juego.partida.configurar(cambios));
  }

  /** Abre o cierra las conversaciones privadas (al cerrarlas se terminan). */
  privados(yoId: string, abiertos: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:privados', () => {
      this.juego.partida.configuracion.permitirPrivados(abiertos);
      return null;
    });
  }

  /** Carga un guion en la sala: uno por defecto o uno importado de un JSON (lo interpreta y resuelve ResolutorGuiones). */
  async guion(yoId: string, peticion: { predeterminado: string } | { json: unknown; archivo?: string }): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'preparacion:guion', async () => {
      try {
        const guion =
          'predeterminado' in peticion
            ? await this.deps.guiones.guionPredeterminado(peticion.predeterminado)
            : await this.deps.guiones.importar(peticion.json, peticion.archivo);
        this.usos.paso(yoId, 'preparacion:guion', () => this.juego.partida.cambiarGuion(guion));
        return null;
      } catch (e) {
        // Un guion inválido trae un mensaje para quien lo carga; cualquier otro fallo, no.
        if (e instanceof GuionInvalidoError) return e.message;
        console.error('[Sala] Error al cargar un guion:', e);
        return 'No se pudo cargar el guion. Inténtalo de nuevo.';
      }
    });
  }

  /**
   * Cambia el fondo de la sala (para todos); contesta (valor) dónde ha quedado. Se sube
   * una imagen; de la Biblioteca vale una imagen o un vídeo, y solo lo público, aunque el narrador tenga cuenta: lo que pide
   * registro no se puede poner a la vista de toda la partida (se copia).
   */
  async fondo(yoId: string, peticion: PeticionFondo): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'preparacion:fondo', async () => {
      const { configuracion } = this.juego.partida;
      if ('predeterminado' in peticion) {
        configuracion.cambiar({ fondo: null });
        return null;
      }
      const guardado = 'imagen' in peticion ? this.fondoSubido(peticion.imagen) : await this.fondoDeBiblioteca(peticion.biblioteca);
      if ('error' in guardado) return guardado.error;
      configuracion.cambiar({ fondo: guardado.ruta });
      return { valor: guardado.ruta };
    });
  }

  /** La imagen que sube el narrador (data URL), guardada. */
  private fondoSubido(imagen: unknown): Guardado {
    const leido = leerDataUrl(imagen);
    return leido ? this.deps.imagenes.guardarFondo(leido.datos) : { error: FONDO_SALA.noValida };
  }

  /** La imagen o el vídeo público de la Biblioteca, guardado (una copia). */
  private async fondoDeBiblioteca(versionId: string): Promise<Guardado> {
    try {
      return this.deps.imagenes.guardarFondoDeBiblioteca(await this.deps.imagenesBiblioteca.leerPublica(versionId));
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'No se ha podido leer el documento.' };
    }
  }

  /** Pone la skin de la sala (la ven todos), que tiene que estar publicada; null la quita. */
  async skin(yoId: string, id: string | null): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'preparacion:skin', async () => {
      if (id !== null && !(await this.deps.skins?.publicada(id))) return 'Esa skin no existe o no está publicada.';
      this.juego.partida.configuracion.cambiar({ skin: id });
      return null;
    });
  }

  /** Pone en juego un NPC (un legendario o un lórico), o lo quita si ya estaba. Lo ven todos. */
  npc(yoId: string, personajeId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:npc', () => this.juego.partida.alternarNpc(personajeId));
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
    return this.usos.hacer(yoId, 'preparacion:stormcatcher', () => this.juego.partida.nombrarStormcatcher(personajeId));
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
    return this.usos.hacer(yoId, 'preparacion:asignarPersonajes', () => this.juego.partida.repartirPersonajes());
  }

  /** Con el Gardener: entrega a los jugadores los personajes ya repartidos (como estén ahora en las fichas). */
  entregarFichas(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'preparacion:entregarFichas', () => {
      this.juego.partida.entregas.entregarFichas();
      return null;
    });
  }
}
