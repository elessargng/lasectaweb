import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Los decoradores de las rutas (@Controlador, @Get…) son los de experimentalDecorators
  oxc: { decorator: { legacy: true } },
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
  },
});
