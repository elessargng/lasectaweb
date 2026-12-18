import type { PerfilSalaDto } from '../../../dto/sala/PerfilSalaDto';

/** Una fila de sala_perfiles. */
export interface FilaPerfil {
  id: number;
  nombre: string;
  datos: string;
  actualizadoEn: string;
}

/** Las filas de la configuración de la sala, en DTO: los datos son JSON (si está roto, null). */
export class SalaConfiguracionFilas {
  datos(texto: string): unknown {
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }

  perfil(fila: FilaPerfil): PerfilSalaDto {
    return { ...fila, datos: this.datos(fila.datos) };
  }
}
