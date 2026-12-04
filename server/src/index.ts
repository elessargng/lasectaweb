// Lo primero: la consola también va a server/logs (ver logAFichero), y el .env
import '@lasecta/backend-comun/infra/logAFichero';
import '@lasecta/backend-comun/infra/entorno';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { carpetaUploads, RUTA_UPLOADS } from '@lasecta/backend-comun/config/uploads';
import { conexionBD } from './database/conexionBD';
import { rutasApi, rutasSala } from './routes';
import { arrancarTareas } from './tareas';

const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
// Las subidas (fotos de perfil, imágenes de la sala, iconos…)
app.use(RUTA_UPLOADS, express.static(carpetaUploads()));
app.use('/api', rutasApi());

// Primero la base de datos; después las tareas, la sala y el servidor
conexionBD().abrir()
  .then(async () => {
    console.log('Database initialized successfully');
    await arrancarTareas();

    const httpServer = http.createServer(app);
    const salaService = rutasSala(httpServer);
    // La partida que había antes de reiniciar, antes de que entre nadie
    await salaService.recuperar();
    // Al apagar, lo último que haya cambiado (se guarda al rato de cada cambio) no se pierde
    for (const senal of ['SIGINT', 'SIGTERM'] as const) {
      process.once(senal, () => void salaService.guardarAhora().finally(() => process.exit(0)));
    }
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database', err);
  });
