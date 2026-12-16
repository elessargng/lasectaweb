import type { SalaAbiertaDto } from '../../../dto/sala/SalaAbiertaDto';

/** Dónde se apuntan las salas abiertas, para volver a abrirlas tras un reinicio. */
export interface ISalaRepository {
  /** Todas, la más antigua primero. */
  todas(): Promise<SalaAbiertaDto[]>;
  crear(sala: SalaAbiertaDto): Promise<void>;
  /** La borra, con su partida en curso. */
  borrar(nombre: string): Promise<void>;
}
