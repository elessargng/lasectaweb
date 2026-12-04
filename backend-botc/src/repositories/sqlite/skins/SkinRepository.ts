import { BaseBDRepository } from '../../BaseBDRepository';
import type { ISkinRepository } from '../../../interfaces/repositories/skins/ISkinRepository';
import type { SkinDto } from '../../../dto/skins/SkinDto';

type Fila = { id: number; nombre: string; publicada: number; actualizadaEn: string; definicion: string };

const aDto = (f: Fila): SkinDto => {
  let definicion = {};
  try {
    definicion = JSON.parse(f.definicion);
  } catch {
    // Una definición rota se ve vacía (la skin no cambia nada)
  }
  return { id: f.id, nombre: f.nombre, publicada: f.publicada === 1, actualizadaEn: f.actualizadaEn, definicion };
};

export class SkinRepository extends BaseBDRepository implements ISkinRepository {
  async listar(): Promise<SkinDto[]> {
    const filas = await this.bd.todas<Fila>('SELECT * FROM skins ORDER BY nombre COLLATE NOCASE');
    return filas.map(aDto);
  }

  async buscar(id: number): Promise<SkinDto | null> {
    const fila = await this.bd.una<Fila>('SELECT * FROM skins WHERE id = ?', [id]);
    return fila ? aDto(fila) : null;
  }

  async existeNombre(nombre: string, salvoId?: number): Promise<boolean> {
    return !!(await this.bd.una('SELECT 1 FROM skins WHERE nombre = ? COLLATE NOCASE AND id != ?', [nombre, salvoId ?? -1]));
  }

  async crear(nombre: string, definicion: string): Promise<number> {
    // El id que le toca, en la misma transacción (y conexión) que la inserta
    return this.bd.transaccion(async (bd) => {
      await bd.ejecutar('INSERT INTO skins (nombre, definicion, publicada, actualizadaEn) VALUES (?, ?, 0, ?)', [
        nombre,
        definicion,
        new Date().toISOString(),
      ]);
      return (await bd.una<{ id: number }>('SELECT last_insert_rowid() AS id'))!.id;
    });
  }

  async actualizar(id: number, cambios: { nombre?: string; definicion?: string; publicada?: boolean }): Promise<boolean> {
    const sets: string[] = ['actualizadaEn = ?'];
    const valores: unknown[] = [new Date().toISOString()];
    const poner = (columna: string, valor: unknown) => {
      sets.push(`${columna} = ?`);
      valores.push(valor);
    };
    if (cambios.nombre !== undefined) poner('nombre', cambios.nombre);
    if (cambios.definicion !== undefined) poner('definicion', cambios.definicion);
    if (cambios.publicada !== undefined) poner('publicada', cambios.publicada ? 1 : 0);
    const r = await this.bd.ejecutar(`UPDATE skins SET ${sets.join(', ')} WHERE id = ?`, [...valores, id]);
    return r.cambios > 0;
  }

  async borrar(id: number): Promise<boolean> {
    const r = await this.bd.ejecutar('DELETE FROM skins WHERE id = ?', [id]);
    return r.cambios > 0;
  }
}
