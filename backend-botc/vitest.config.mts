import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Los decoradores de las rutas (@Controlador, @Get…) son los de experimentalDecorators
  oxc: { decorator: { legacy: true } },
  resolve: {
    // Lo común, de su código (sin compilar): así los tests no dependen de su dist
    alias: [{ find: /^@lasecta\/backend-comun\/(.*)$/, replacement: path.resolve(__dirname, '../backend-comun/src/$1') }],
  },
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    // Las sesiones se firman con JWT_SECRET (sin él no hay sesiones): el de las pruebas
    env: { JWT_SECRET: 'secreto-de-las-pruebas' },
  },
});
