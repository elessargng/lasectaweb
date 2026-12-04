import fs from 'fs';
import { azarSeguro } from '../../../infra/azar';
import { LiveKitProveedor } from '../../../infra/videollamada/LiveKitProveedor';
import { leerConfigJev } from '../../../config/jev';
import { leerConfigVideollamada } from '../../../config/videollamada';
import { CuentaRepository } from '../../../repositories/api/botc/cuentas/CuentaRepository';
import { CuentaModel } from '../../../models/botc/cuentas/CuentaModel';
import { ImagenDiscoRepository } from '../../../repositories/disco/comun/ImagenRepository';
import { NarradorJevRepository } from '../../../repositories/api/botc/narrador/NarradorJevRepository';
import { BolsasRecientesRepository } from '../../../repositories/sqlite/botc/sala/BolsasRecientesRepository';
import { MemoriaChatRepository } from '../../../repositories/memoria/botc/sala/ChatRepository';
import { EstadisticasRepository } from '../../../repositories/sqlite/botc/estadisticas/EstadisticasRepository';
import { EstadisticasModel } from '../../../models/botc/estadisticas/EstadisticasModel';
import { PartidaEnCursoRepository } from '../../../repositories/sqlite/botc/sala/PartidaEnCursoRepository';
import { GuionService } from '../catalogo/GuionService';
import { LibraryService } from '../../web/biblioteca/LibraryService';
import type { DependenciasSala } from './puertos';

/** Lo que usa la sala de juego de verdad (en los tests, el arnés le pasa las suyas). */
export function dependenciasDeLaSala(): DependenciasSala {
  // Las cuentas son de la web: el avatar de cada una, de su API
  const cuentas = new CuentaModel(new CuentaRepository());
  const estadisticas = new EstadisticasModel(new EstadisticasRepository());
  const biblioteca = new LibraryService();
  const configJev = leerConfigJev();
  const configVideollamada = leerConfigVideollamada();
  if (!configVideollamada) {
    console.log('[Videollamada] Sin LIVEKIT_URL/LIVEKIT_API_KEY/LIVEKIT_API_SECRET: la sala no tendrá cámaras ni micrófonos.');
  }
  return {
    guiones: new GuionService(),
    // El azar de verdad (crypto): el reparto, la bolsa al azar, el narrador virtual…
    azar: azarSeguro,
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
    // se leen sin usuario, como alguien sin cuenta (lo que pide registro no vale)
    imagenesBiblioteca: {
      leerPublica: async (versionId) => {
        const info = await biblioteca.getVersionDownloadInfo(versionId, undefined).catch(() => {
          throw new Error('Esa imagen no está en la parte pública de la Biblioteca.');
        });
        if (!info.mimeType.startsWith('image/')) throw new Error('Ese documento no es una imagen.');
        return fs.promises.readFile(info.absolutePath);
      },
    },
    // Cámaras y micrófonos: el servidor LiveKit, si está configurado (LIVEKIT_*)
    video: configVideollamada ? new LiveKitProveedor(configVideollamada) : null,
    guardarPartida: (registro) => estadisticas.guardar(registro),
    contarPartidas: (userId) => estadisticas.contarPartidas(userId),
    // La partida en curso, en la base de datos: sobrevive a un reinicio del servidor
    partidaEnCurso: new PartidaEnCursoRepository(),
  };
}
