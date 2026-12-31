import { azarSeguro } from './azarSeguro';
import { VideollamadaRepository } from '../../repositories/api/sala/VideollamadaRepository';
import { leerConfigHistoria } from '../../config/historia';
import { leerConfigJev } from '../../config/jev';
import { leerConfigVideollamada } from '../../config/videollamada';
import { CuentaRepository } from '../../repositories/api/cuentas/CuentaRepository';
import { CuentaModel } from '../../models/cuentas/CuentaModel';
import { ImagenDiscoRepository } from '@lasecta/backend-comun/repositories/disco/ImagenRepository';
import { NarradorJevRepository } from '../../repositories/api/narrador/NarradorJevRepository';
import { BolsasRecientesRepository } from '../../repositories/sqlite/sala/BolsasRecientesRepository';
import { MemoriaChatRepository } from '../../repositories/memoria/sala/ChatRepository';
import { EstadisticasRepository } from '../../repositories/sqlite/estadisticas/EstadisticasRepository';
import { EstadisticasModel } from '../../models/estadisticas/EstadisticasModel';
import { PartidaEnCursoRepository } from '../../repositories/sqlite/sala/PartidaEnCursoRepository';
import { ResolutorGuiones } from '../catalogo/ResolutorGuiones';
import { CatalogoSkins } from '../skins/CatalogoSkins';
import { ImagenBibliotecaRepository } from '../../repositories/api/sala/ImagenBibliotecaRepository';
import type { DependenciasSala } from './puertos';

type De<K extends keyof DependenciasSala> = Pick<DependenciasSala, K>;

/** Lo que es de la sala misma: guiones, skins (la que pone el narrador tiene que estar publicada), el azar de verdad (crypto), las imágenes que se suben (en disco, UPLOAD_DIR/sala) y los mensajes (en memoria, como la sala). */
function deLaSalaMisma(): De<'guiones' | 'skins' | 'azar' | 'imagenes' | 'mensajes'> {
  return { guiones: new ResolutorGuiones(), skins: new CatalogoSkins(), azar: azarSeguro, imagenes: new ImagenDiscoRepository(), mensajes: new MemoriaChatRepository() };
}

/**
 * Lo que es de la web: el avatar de cada cuenta, de su API, y los fondos que se eligen
 * de las imágenes públicas de la Biblioteca (se descargan sin sesión, como alguien sin
 * cuenta: lo que pide registro no vale).
 */
function deLaWeb(): De<'avatarDe' | 'imagenesBiblioteca'> {
  const cuentas = new CuentaModel(new CuentaRepository());
  return { avatarDe: async (id) => (await cuentas.una(id))?.profilePicture || null, imagenesBiblioteca: new ImagenBibliotecaRepository() };
}

/** Jarvis: el modelo JEV del servidor (JEV_API_KEY), el mismo para todos; y las bolsas del narrador virtual en las últimas partidas de cada usuario. */
function delNarradorVirtual(): De<'modelosIA' | 'bolsasRecientes'> {
  const configJev = leerConfigJev();
  return { modelosIA: async () => (configJev ? new NarradorJevRepository(configJev) : null), bolsasRecientes: new BolsasRecientesRepository() };
}

/** Cámaras y micrófonos: el servidor LiveKit, si está configurado (LIVEKIT_*). */
function delVideo(): De<'video'> {
  const config = leerConfigVideollamada();
  if (!config) console.log('[Videollamada] Sin LIVEKIT_URL/LIVEKIT_API_KEY/LIVEKIT_API_SECRET: la sala no tendrá cámaras ni micrófonos.');
  return { video: config ? new VideollamadaRepository(config) : null };
}

/** Las partidas: las estadísticas al acabar y la partida en curso, en la base de datos (sobrevive a un reinicio del servidor). */
function deLasPartidas(): De<'guardarPartida' | 'contarPartidas' | 'partidaEnCurso' | 'cambioSinHecho'> {
  const estadisticas = new EstadisticasModel(new EstadisticasRepository());
  return {
    guardarPartida: (registro) => estadisticas.guardar(registro),
    contarPartidas: (userId) => estadisticas.contarPartidas(userId),
    partidaEnCurso: new PartidaEnCursoRepository(),
    cambioSinHecho: leerConfigHistoria().cambioSinHecho,
  };
}

/** Lo que usa la sala de juego de verdad (en los tests, el arnés le pasa las suyas). */
export function dependenciasDeLaSala(): DependenciasSala {
  return { ...deLaSalaMisma(), ...deLaWeb(), ...delNarradorVirtual(), ...delVideo(), ...deLasPartidas() };
}
