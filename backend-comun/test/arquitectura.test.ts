import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { archivosTs, medir } from '../src/pruebas/medidas';
import { clasesLargas, codigoSueltoLargo, funcionesLargas, justificacionesMal, muchosParametros } from '../src/pruebas/reglasDeTamano';
import { JUSTIFICADAS, PENDIENTES } from './arquitectura.pendientes';

/**
 * Las reglas de tamaño y responsabilidad (2026-12-15) en lo que comparten los
 * servidores: las mismas que en cada uno (ver backend-botc/test/arquitectura.test.ts).
 * Lo que aún no cumple está en arquitectura.pendientes.ts: la lista solo puede menguar.
 */
const SRC = path.resolve(__dirname, '../src');

describe('tamaño y responsabilidad', () => {
  const medidas = medir(SRC);

  it('ninguna clase pasa de 100 líneas', () => {
    expect(clasesLargas(medidas)).toEqual([]);
  });

  it('ningún archivo tiene más de 100 líneas de código fuera de las clases (sin contar dto ni interfaces)', () => {
    expect(codigoSueltoLargo(medidas, ['dto', 'interfaces'])).toEqual([]);
  });

  it('ninguna función tiene más de 4 parámetros (un objeto cuenta como uno)', () => {
    expect(muchosParametros(medidas)).toEqual([]);
  });

  it('ninguna función pasa de 10 líneas, salvo las justificadas', () => {
    expect(funcionesLargas(medidas, JUSTIFICADAS), 'Pártela (o, si es de un controlador o un repositorio, justifícala)').toEqual(PENDIENTES.funcionesLargas);
  });

  it('las funciones justificadas tienen motivo, son de controllers, repositories o database y siguen siendo largas', () => {
    expect(justificacionesMal(medidas, JUSTIFICADAS, ['controllers', 'repositories', 'database'])).toEqual([]);
  });

  it('los repositorios y los modelos no leen el entorno (process.env): reciben su configuración', () => {
    const leen = archivosTs(SRC).filter(
      (f) => /^(repositories|models)\//.test(f) && /process\.env/.test(fs.readFileSync(path.join(SRC, f), 'utf8')),
    );
    expect(leen.sort()).toEqual([...PENDIENTES.leenElEntorno].sort());
  });
});
