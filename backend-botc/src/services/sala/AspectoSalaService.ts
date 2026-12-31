import { leerDataUrl } from '@lasecta/backend-comun/models/imagenes';
import { FONDO_SALA } from '../../models/sala/imagenes';
import { ImagenesSalaModel, type Guardado } from '../../models/sala/ImagenesSalaModel';
import { PERMISOS, type PeticionFondo, type UsoPreparacion } from '../../models/sala/usos/preparacion';
import type { SalaCompartida } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';

/**
 * Los casos de uso del aspecto de la sala, que pone el narrador y ven todos: el
 * fondo y la skin. Si cambia, avisa para que la sala se mande a todos.
 */
export class AspectoSalaService {
  private readonly usos: UsosSala<UsoPreparacion>;
  private readonly imagenes: ImagenesSalaModel;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(private readonly sala: SalaCompartida) {
    this.imagenes = new ImagenesSalaModel(sala.deps.imagenes);
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /**
   * Cambia el fondo de la sala (para todos); contesta (valor) dónde ha quedado. Se sube
   * una imagen; de la Biblioteca vale una imagen o un vídeo, y solo lo público, aunque el narrador tenga cuenta: lo que pide
   * registro no se puede poner a la vista de toda la partida (se copia).
   */
  async fondo(yoId: string, peticion: PeticionFondo): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'preparacion:fondo', async () => {
      const guardado = await this.guardarFondo(peticion);
      if (guardado && 'error' in guardado) return guardado.error;
      this.sala.juego.partida.configuracion.cambiar({ fondo: guardado?.ruta ?? null });
      return guardado ? { valor: guardado.ruta } : null;
    });
  }

  /** El fondo que se pide, ya guardado (o por qué no); null: el predeterminado. */
  private async guardarFondo(peticion: PeticionFondo): Promise<Guardado | null> {
    if ('predeterminado' in peticion) return null;
    return 'imagen' in peticion ? this.fondoSubido(peticion.imagen) : this.fondoDeBiblioteca(peticion.biblioteca);
  }

  /** La imagen que sube el narrador (data URL), guardada. */
  private fondoSubido(imagen: unknown): Guardado {
    const leido = leerDataUrl(imagen);
    return leido ? this.imagenes.guardarFondo(leido.datos) : { error: FONDO_SALA.noValida };
  }

  /** La imagen o el vídeo público de la Biblioteca, guardado (una copia). */
  private async fondoDeBiblioteca(versionId: string): Promise<Guardado> {
    try {
      return this.imagenes.guardarFondoDeBiblioteca(await this.sala.deps.imagenesBiblioteca.leerPublica(versionId));
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'No se ha podido leer el documento.' };
    }
  }

  /** Pone la skin de la sala (la ven todos), que tiene que estar publicada; null la quita. */
  async skin(yoId: string, id: string | null): Promise<ResultadoUso> {
    return this.usos.hacerAsincrono(yoId, 'preparacion:skin', async () => {
      if (id !== null && !(await this.sala.deps.skins?.publicada(id))) return 'Esa skin no existe o no está publicada.';
      this.sala.juego.partida.configuracion.cambiar({ skin: id });
      return null;
    });
  }
}
