/**
 * Lo que aún no cumple las reglas de tamaño y responsabilidad (2026-12-15) en
 * backend-botc. El refactor (ver el plan refactor-reglas-botc) vacía estas listas: cuando algo
 * se arregla, se quita de aquí (el test falla si sobra o si falta algo). No se añade nada nuevo.
 */
export const PENDIENTES = {
  /** Clases de más de 100 líneas (archivo:Clase): partirlas por responsabilidad única. */
  clasesLargas: [
  ],
  /** Archivos con más de 100 líneas de código fuera de las clases: agruparlo mejor. */
  codigoSuelto: [
    'controllers/rutas/salaPorSocket.ts',
    'database/sqlite/migraciones.ts',
    'models/catalogo/guiones.ts',
    'models/estadisticas/estadisticas.ts',
    'models/skins/skins.ts',
    'models/skins/ventanas.ts',
  ],
  /** Funciones de más de 4 parámetros (archivo:nombre). */
  muchosParametros: [
    'models/estadisticas/estadisticas.ts:resumenDe',
  ],
  /** Funciones de más de 10 líneas, por archivo (las justificadas van en JUSTIFICADAS). */
  funcionesLargas: {
    'config/personajes.ts': ['leerConfigPersonajes'],
    'controllers/catalogo/TraduccionController.ts': ['TraduccionController.traducciones'],
    'controllers/rutas/salaPorSocket.ts': ['(anónima)', 'abrirSalaPorSocket'],
    'controllers/sala/NocheController.ts': ['borrador'],
    'controllers/sala/PreparacionController.ts': ['ajustes'],
    'controllers/sala/SalaConfiguracionController.ts': ['SalaConfiguracionController.borrarPerfil'],
    'controllers/sala/SalaController.ts': ['SalaController.identificar'],
    'controllers/sala/SenalamientoController.ts': ['SenalamientoController.empezar'],
    'database/sqlite/migraciones.ts': ['(anónima)', '(anónima)', '(anónima)', 'migracionesBotc', 'migrar'],
    'index.ts': ['(anónima)'],
    'models/catalogo/guiones.ts': ['deCatalogo', 'propio', 'resolverGuion'],
    'models/catalogo/lectorGuionJson.ts': ['leerGuionJson', 'personajePropio'],
    'models/estadisticas/estadisticas.ts': ['jugadoresPublicos', 'resumenDe', 'verPartida'],
    'models/skins/skins.ts': ['(anónima)', 'cadenaDe', 'comprobarContraste', 'escribirRuta', 'idDeNombre', 'leerDefinicion', 'leerEfectos', 'leerFondo', 'leerPropio', 'mapearArchivos', 'prepararDefinicion', 'procedencias', 'validarSkin'],
    'models/skins/ventanas.ts': ['comprobarContrastes'],
    'routes.ts': ['controladoresApi', 'rutasApi'],
    'services/estadisticas/EstadisticasService.ts': ['EstadisticasService.resumen'],
    'services/sala/ChatService.ts': ['ChatService.enviar'],
    'services/sala/SalaConfiguracionService.ts': ['SalaConfiguracionService.guardarPerfil'],
    'services/sala/SalaService.ts': ['SalaService.llegada'],
    'services/sala/VideoDeLaSala.ts': ['VideoDeLaSala.pase', 'VideoDeLaSala.sincronizar'],
    'services/sala/dependenciasSala.ts': ['dependenciasDeLaSala'],
  } as Record<string, string[]>,
  /** Servicios que usan otros servicios. */
  serviciosQueUsanServicios: [] as string[],
  /** Modelos que leen el entorno (process.env) en lugar de recibirlo. */
  modelosQueLeenElEntorno: [] as string[],
  /** Archivos con SQL fuera de las clases XConsultas y de database/. */
  sqlFueraDeConsultas: [] as string[],
};

/**
 * Funciones de más de 10 líneas que se quedan así, con su motivo (archivo:nombre → motivo).
 * Solo en controllers, repositories y database, y revisadas una a una.
 */
export const JUSTIFICADAS: Record<string, string> = {};
