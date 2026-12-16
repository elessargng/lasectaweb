import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * En desarrollo, /botc (la lista de salas) y /botc/nombre (una sala) sirven botc.html,
 * como hace nginx en producción (deploy/nginx-botc.conf): si no, caerían en la web.
 */
const rutasDeSalas = (): Plugin => ({
  name: 'rutas-de-salas',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/botc(\/[a-z0-9-]+)?\/?(\?.*)?$/.test(req.url ?? '')) req.url = '/botc.html'
      next()
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), rutasDeSalas()],
  envDir: '../',
  // Dos páginas: la web (index.html) y Clocktower online (botc.html), cada una con su bundle
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        botc: 'botc.html'
      }
    }
  },
  // Los workers como módulos (el de la voz neuronal carga sus librerías al usarlas)
  worker: { format: 'es' },
  server: {
    host: '0.0.0.0', // Esto permite conexiones externas
    port: 5173,
    allowedHosts: ['elessartinuviel.duckdns.org']
  }
})
