/**
 * Lo que aún no cumple las reglas de tamaño y responsabilidad (2026-12-15) en
 * backend-botc. El refactor (ver el plan refactor-reglas-botc) vacía estas listas: cuando algo
 * se arregla, se quita de aquí (el test falla si sobra o si falta algo). No se añade nada nuevo.
 */
export const PENDIENTES = {
  /** Clases de más de 100 líneas (archivo:Clase): partirlas por responsabilidad única. */
  clasesLargas: [
    'models/narradorVirtual/etapas/Dia.ts:Nominaciones',
    'models/narradorVirtual/etapas/Noche.ts:Noche',
    'models/partida/Partida.ts:Partida',
    'services/sala/VistaPartida.ts:VistaPartida',
  ],
  /** Archivos con más de 100 líneas de código fuera de las clases: agruparlo mejor. */
  codigoSuelto: [
    'controllers/rutas/salaPorSocket.ts',
    'database/sqlite/migraciones.ts',
    'models/catalogo/guiones.ts',
    'models/estadisticas/estadisticas.ts',
    'models/narradorVirtual/frases.ts',
    'models/narradorVirtual/preparacion.ts',
    'models/partida/habilidades/HabilidadNocturna.ts',
    'models/partida/proyecciones/resumenPartida.ts',
    'models/skins/skins.ts',
    'models/skins/ventanas.ts',
    'services/sala/VistaPartida.ts',
  ],
  /** Funciones de más de 4 parámetros (archivo:nombre). */
  muchosParametros: [
    'models/estadisticas/estadisticas.ts:resumenDe',
    'models/narradorVirtual/estrategias/ConRespaldo.ts:ConRespaldo.constructor',
    'models/narradorVirtual/noche/criterioDroison.ts:opcionesFalsas',
    'models/narradorVirtual/preparacion.ts:elegirBolsa',
    'models/partida/habilidades/HabilidadNocturna.ts:informar',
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
    'models/narradorVirtual/NarradorVirtual.ts': ['NarradorVirtual.anadir'],
    'models/narradorVirtual/contestarPregunta.ts': ['contestarPregunta'],
    'models/narradorVirtual/contexto/FotoPartida.ts': ['fotoPartida'],
    'models/narradorVirtual/contexto/extractores.ts': ['(anónima)', 'contextoPara', 'plaza', 'sujeto'],
    'models/narradorVirtual/desenlaces.ts': ['elegirDesenlace'],
    'models/narradorVirtual/estrategias/ConRespaldo.ts': ['ConRespaldo.intentar'],
    'models/narradorVirtual/estrategias/EstrategiaNarrador.ts': ['elegirVarios'],
    'models/narradorVirtual/estrategias/Jarvis.ts': ['Jarvis.contexto', 'Jarvis.elegir'],
    'models/narradorVirtual/etapas/Dia.ts': ['Nominaciones.alCambiar', 'Nominaciones.alPedir', 'Nominaciones.nominar', 'Nominaciones.quizaAnochece', 'Nominaciones.terminarDia'],
    'models/narradorVirtual/etapas/EsperandoJugadores.ts': ['EsperandoJugadores.alCambiar'],
    'models/narradorVirtual/etapas/Noche.ts': ['Noche.amanecer', 'Noche.correr', 'Noche.elegirNuevoImp', 'Noche.esperarEleccion', 'Noche.hastaComoMucho', 'Noche.ponerQuienCreeSerOtro', 'Noche.resolverFila'],
    'models/narradorVirtual/etapas/Revelando.ts': ['Revelando.alEntrar', 'Revelando.revelar'],
    'models/narradorVirtual/etapas/Violinista.ts': ['Violinista.correr', 'Violinista.eligeElDemonio'],
    'models/narradorVirtual/final/comprobarFinal.ts': ['comprobarFinal', 'heredadosADemonio'],
    'models/narradorVirtual/final/cronica.ts': ['cronicaDe', 'describirInformacion', 'fraseAlRevelar'],
    'models/narradorVirtual/frases.ts': ['alRevelar', 'porNoches'],
    'models/narradorVirtual/grimorio.ts': ['(anónima)', 'describirEnvio', 'instantaneaGrimorio', 'mensaje'],
    'models/narradorVirtual/noche/criterioDroison.ts': ['(anónima)', 'opcionesFalsas'],
    'models/narradorVirtual/noche/informacionFalsa.ts': ['informacionesFalsas'],
    'models/narradorVirtual/noche/planificarNoche.ts': ['planificarNoche'],
    'models/narradorVirtual/noche/requisitos.ts': ['cumplirRequisitos', 'ponerFaroles'],
    'models/narradorVirtual/noche/revisiones.ts': ['droison', 'elegirOpcion'],
    'models/narradorVirtual/plazaDeJuego.ts': ['sinEntender'],
    'models/narradorVirtual/preparacion.ts': ['elegir', 'elegirBolsa', 'prepararPartida'],
    'models/partida/Configuracion.ts': ['cambiosNoValen'],
    'models/partida/Jugador.ts': ['Jugador.morir'],
    'models/partida/Partida.ts': ['Partida.(anónima)', 'Partida.asientoDiario', 'Partida.cambiarGuion', 'Partida.constructor', 'Partida.copiarFaroles', 'Partida.ejecutar', 'Partida.empezarLilmonsta', 'Partida.empezarRevelacion', 'Partida.empezarSenalamiento', 'Partida.enviarAlDespertar', 'Partida.enviarGrimorio', 'Partida.enviarGrimorioDeLaPlaza', 'Partida.fotoDeLaPlaza', 'Partida.instantanea', 'Partida.irANoche', 'Partida.limpiarGrimorio', 'Partida.mandarDelNarrador', 'Partida.nominar', 'Partida.resolverLilmonsta', 'Partida.restaurar', 'Partida.revelarGrimorio', 'cambioSinHecho'],
    'models/partida/grimorioEnviado.ts': ['componerGrimorio'],
    'models/partida/habilidades/HabilidadNocturna.ts': ['informar', 'segunRegistros'],
    'models/partida/mensajeDespertar.ts': ['componerMensaje'],
    'models/partida/preguntaPartida.ts': ['describirPreguntaPartida', 'leerPreguntaPartida'],
    'models/partida/proyecciones/historiaAsientos.ts': ['nochesPorAsiento', 'personajesPorAsiento'],
    'models/partida/proyecciones/resumenPartida.ts': ['(anónima)', 'resumenPartida'],
    'models/partida/proyecciones/votaciones.ts': ['votaciones'],
    'models/personajes/Percepcion.ts': ['percepcionReal'],
    'models/personajes/adivina.ts': ['Adivina.saber'],
    'models/personajes/alcalde.ts': ['alterarObjetivo'],
    'models/personajes/artista.ts': ['preguntarComoArtista'],
    'models/personajes/espia.ts': ['alterarPercepcion'],
    'models/personajes/exterminador.ts': ['contarDisparo', 'exterminar', 'morirDeUnDisparo'],
    'models/personajes/imp.ts': ['Imp.marcar'],
    'models/personajes/lilMonsta.ts': ['esbirrosLilmonsta'],
    'models/personajes/patoso.ts': ['cerrarPatosos', 'contarPatoso'],
    'models/personajes/reclusa.ts': ['alterarPercepcion'],
    'models/personajes/relojero.ts': ['Relojero.(anónima)', 'Relojero.informacion'],
    'models/personajes/revolucionario.ts': ['mismoAlineamiento'],
    'models/personajes/sabio.ts': ['Sabio.informacion'],
    'models/sala/configuracion.ts': ['prepararConfiguracion'],
    'models/sala/usos/narradorVirtual.ts': ["'narradorVirtual:seguirNominando'"],
    'models/sala/video.ts': ['permisosEnMesa'],
    'models/skins/skins.ts': ['(anónima)', 'cadenaDe', 'comprobarContraste', 'escribirRuta', 'idDeNombre', 'leerDefinicion', 'leerEfectos', 'leerFondo', 'leerPropio', 'mapearArchivos', 'prepararDefinicion', 'procedencias', 'validarSkin'],
    'models/skins/ventanas.ts': ['comprobarContrastes'],
    'routes.ts': ['controladoresApi', 'rutasApi'],
    'services/estadisticas/EstadisticasService.ts': ['EstadisticasService.resumen'],
    'services/sala/ChatService.ts': ['ChatService.enviar'],
    'services/sala/SalaConfiguracionService.ts': ['SalaConfiguracionService.guardarPerfil'],
    'services/sala/SalaService.ts': ['SalaService.llegada'],
    'services/sala/VideoDeLaSala.ts': ['VideoDeLaSala.pase', 'VideoDeLaSala.sincronizar'],
    'services/sala/VistaPartida.ts': ['VistaPartida.(anónima)', 'VistaPartida.comoLaVeSuJugador', 'VistaPartida.constructor', 'VistaPartida.para', 'VistaPartida.sinGrimorio', 'narradorVirtualDto', 'nominacionDto', 'nominacionSecreta', 'participanteDto', 'senalamientoDto'],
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
