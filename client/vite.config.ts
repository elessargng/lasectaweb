import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * En desarrollo, /play (la lista de salas) y /play/nombre (una sala) sirven play.html,
 * como hace nginx en producción (deploy/nginx-botc.conf): si no, caerían en la web.
 * Las rutas de antes (/botc y /botc/nombre) redirigen a las nuevas, también como allí.
 */
const rutasDeSalas = (): Plugin => ({
  name: 'rutas-de-salas',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const antigua = /^\/botc(\/[a-z0-9-]+)?\/?(\?.*)?$/.exec(req.url ?? '')
      if (antigua) {
        res.writeHead(302, { Location: `/play${antigua[1] ?? ''}${antigua[2] ?? ''}` })
        return res.end()
      }
      if (/^\/play(\/[a-z0-9-]+)?\/?(\?.*)?$/.test(req.url ?? '')) req.url = '/play.html'
      next()
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), rutasDeSalas()],
  envDir: '../',
  // Dos páginas: la web (index.html) y Clocktower online (play.html), cada una con su bundle
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        play: 'play.html'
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
