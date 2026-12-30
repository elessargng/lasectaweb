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

/** Lo que usa la sala de juego de verdad (en los tests, el arnés le pasa las suyas). */
export function dependenciasDeLaSala(): DependenciasSala {
  // Las cuentas son de la web: el avatar de cada una, de su API
  const cuentas = new CuentaModel(new CuentaRepository());
  const estadisticas = new EstadisticasModel(new EstadisticasRepository());
  const configJev = leerConfigJev();
  const configVideollamada = leerConfigVideollamada();
  if (!configVideollamada) {
    console.log('[Videollamada] Sin LIVEKIT_URL/LIVEKIT_API_KEY/LIVEKIT_API_SECRET: la sala no tendrá cámaras ni micrófonos.');
  }
  return {
    guiones: new ResolutorGuiones(),
    // Las skins (la que pone el narrador tiene que estar publicada)
    skins: new CatalogoSkins(),
    // El azar de verdad (crypto): el reparto, la bolsa al azar, el narrador virtual…
    azar: azarSeguro,
    cambioSinHecho: leerConfigHistoria().cambioSinHecho,
    avatarDe: async (id) => (await cuentas.una(id))?.profilePicture || null,
    // Los avatares y fondos que se suben a la sala, en disco (UPLOAD_DIR/sala)
    imagenes: new ImagenDiscoRepository(),
    // Jarvis: el modelo JEV del servidor (JEV_API_KEY), el mismo para todos
    modelosIA: async () => (configJev ? new NarradorJevRepository(configJev) : null),
    // Las bolsas del narrador virtual en las últimas partidas de cada usuario
    bolsasRecientes: new BolsasRecientesRepository(),
    // Los mensajes de la sala, en memoria (como la sala)
    mensajes: new MemoriaChatRepository(),
    // Los fondos de la sala se pueden elegir de las imágenes públicas de la Biblioteca:
    // se descargan de la API de la web sin sesión, como alguien sin cuenta (lo que pide registro no vale)
    imagenesBiblioteca: new ImagenBibliotecaRepository(),
    // Cámaras y micrófonos: el servidor LiveKit, si está configurado (LIVEKIT_*)
    video: configVideollamada ? new VideollamadaRepository(configVideollamada) : null,
    guardarPartida: (registro) => estadisticas.guardar(registro),
    contarPartidas: (userId) => estadisticas.contarPartidas(userId),
    // La partida en curso, en la base de datos: sobrevive a un reinicio del servidor
    partidaEnCurso: new PartidaEnCursoRepository(),
  };
}
