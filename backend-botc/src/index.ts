// Lo primero: la consola también va a logs/ (ver logAFichero), y el .env
import '@lasecta/backend-comun/config/logAFichero';
import '@lasecta/backend-comun/config/entorno';
import path from 'path';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { carpetaUploads, RUTA_UPLOADS } from '@lasecta/backend-comun/config/uploads';
import { conexionBD } from './database/conexionBD';
import { leerConfigPersonajes } from './config/personajes';
import { leerConfigSkins } from './config/skins';
import { rutasApi, rutasSala, salasDeJuego } from './routes';
import { arrancarTareas } from './tareas';

// Las subidas, en la carpeta de la web (UPLOAD_DIR, que si es relativa lo es a backend-web, como allí):
// en la misma máquina, los avatares, fondos e iconos de siempre siguen donde estaban
process.env.UPLOAD_DIR = path.resolve(process.cwd(), '../backend-web', process.env.UPLOAD_DIR || './uploads');

/** El puerto de Clocktower online (el de la web es PORT). */
const PORT = process.env.BOTC_PORT || 5010;

const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
// Los iconos propios de los personajes (personajes/iconos del repositorio), por delante de los descargados
const personajes = leerConfigPersonajes();
app.use(personajes.rutaPublicaIconos, express.static(personajes.carpetaIconosPropios, { extensions: false, index: false }));
// Las subidas de la sala (avatares y fondos) y los iconos de los personajes
app.use(RUTA_UPLOADS, express.static(carpetaUploads()));
// Los archivos de las skins: primero las del repositorio (la de serie y las que vienen con el
// código) y luego las del gestor (con lo subido que espera a guardarse, en .pendiente)
// Los iconos SVG, como imágenes y nada más: aunque se abran sueltos, no ejecutan nada ni cargan otros archivos
const skins = leerConfigSkins();
const soloDibujo = (res: http.ServerResponse, ruta: string) => {
  if (!ruta.toLowerCase().endsWith('.svg')) return;
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  res.setHeader('X-Content-Type-Options', 'nosniff');
};
app.use(
  skins.rutaPublica,
  express.static(skins.carpetaRepo, { setHeaders: soloDibujo }),
  express.static(skins.carpetaLocal, { dotfiles: 'allow', setHeaders: soloDibujo }),
);
// Las salas de juego: las mismas para la API (la lista, crear una) y para el socket
const salas = salasDeJuego();
app.use('/api', rutasApi(salas));

/**
 * Las tareas, las salas y el servidor: las salas que había antes de reiniciar, cada una
 * con su partida, antes de que entre nadie; y al apagar, lo último que haya cambiado
 * (se guarda al rato de cada cambio) no se pierde.
 */
async function arrancar(): Promise<void> {
  console.log('Database initialized successfully');
  await arrancarTareas(salas);
  const httpServer = http.createServer(app);
  rutasSala(httpServer, salas);
  await salas.recuperarTodas();
  for (const senal of ['SIGINT', 'SIGTERM'] as const) process.once(senal, () => void salas.guardarTodas().finally(() => process.exit(0)));
  httpServer.listen(PORT, () => console.log(`Clocktower online running on port ${PORT}`));
}

// Primero la base de datos; después, lo demás
conexionBD().abrir().then(arrancar).catch((err) => console.error('Failed to initialize database', err));
