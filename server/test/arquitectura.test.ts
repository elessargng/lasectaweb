import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { PODERES_BOLSA } from '../src/models/botc/personajes';

/**
 * Las capas del servidor y quién puede usar a quién. El dominio (models) y los casos
 * de uso (services) no saben cómo se envían las cosas: los Dto (views/dto) solo los
 * montan las vistas (VistaPartida) y los usan los controladores.
 */

const SRC = path.resolve(__dirname, '../src');

/** Los archivos .ts de una carpeta de src, con su ruta relativa a src. */
function archivos(carpeta: string): string[] {
  const dir = path.join(SRC, carpeta);
  return fs.readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts'))
    .map((f) => path.posix.join(carpeta, f.split(path.sep).join('/')));
}

/** Lo que importa un archivo (las rutas, ya resueltas y relativas a src). */
function importsDe(archivo: string): string[] {
  const texto = fs.readFileSync(path.join(SRC, archivo), 'utf8');
  return [...texto.matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)].map((m) =>
    path.posix.normalize(path.posix.join(path.posix.dirname(archivo), m[1])),
  );
}

/** Los que importan algo de views: lo que hay que corregir. */
const usaVistas = (archivo: string) => importsDe(archivo).some((i) => i === 'views' || i.startsWith('views/'));

describe('arquitectura', () => {
  const capas = ['models', 'services'].flatMap(archivos);

  it('el dominio y los servicios no usan los Dto: los monta la vista', () => {
    const fuera = capas.filter(usaVistas);
    expect(fuera, 'Estos archivos usan views/: el Dto se monta en la vista, no aquí').toEqual([]);
  });

  const CONTRATO = ['dto', 'interfaces', 'tipos'].map((c) => `views/${c}`);

  it('el contrato con el cliente (views/dto, interfaces y tipos) no usa nada del dominio (lo comprueba views/botc/contrato.ts)', () => {
    const fuera = CONTRATO.flatMap(archivos).filter((f) =>
      importsDe(f).some((i) => !CONTRATO.some((c) => i.startsWith(`${c}/`))),
    );
    expect(fuera, 'Estos usan algo de fuera del contrato: que copien el tipo y lo comprueben en contrato.ts').toEqual([]);
  });

  it('en dto solo hay Dto, en interfaces solo interfaces (las de los repositorios, IXRepository) y en tipos solo types: uno por archivo, que se llama como él, con sus constantes', () => {
    const propio = (f: string) => path.posix.basename(f, '.ts');
    /** La declaración del archivo (sin contar sus constantes), o null si no hay justo una. */
    const declaracion = (f: string) => {
      const d = [...fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/^export (interface|type|class|enum) (\w+)/gm)];
      return d.length === 1 && d[0][2] === propio(f) ? { clase: d[0][1], nombre: d[0][2] } : null;
    };
    const mal = [
      ...['views/dto', 'dto'].flatMap(archivos).filter((f) => declaracion(f)?.clase !== 'interface' || !propio(f).endsWith('Dto')),
      ...archivos('interfaces/repositories').filter((f) => declaracion(f)?.clase !== 'interface' || !/^I\w+Repository$/.test(propio(f))),
      ...archivos('interfaces/database').filter((f) => declaracion(f)?.clase !== 'interface' || !/^I\w+$/.test(propio(f))),
      ...archivos('views/interfaces').filter((f) => declaracion(f)?.clase !== 'interface' || propio(f).endsWith('Dto')),
      ...archivos('views/tipos').filter((f) => declaracion(f)?.clase !== 'type'),
    ];
    expect(mal).toEqual([]);
  });

  it('los servicios y los controladores no conocen a ningún personaje: usan la lista de models/botc/personajes', () => {
    const comunes = ['models/botc/personajes', 'models/botc/personajes/DeclaracionDia', 'models/botc/personajes/idPersonaje'];
    const fuera = ['services', 'controllers'].flatMap(archivos).filter((f) =>
      importsDe(f).some((i) => i.startsWith('models/botc/personajes') && !comunes.includes(i)),
    );
    expect(fuera, 'Estos archivos usan un personaje concreto: que lo traiga su archivo y vaya en la lista').toEqual([]);
  });

  it('cada manejador HTTP de un controlador declara su ruta con un decorador (@Get, @Post…), y su controlador, su prefijo', () => {
    const sinRuta = archivos('controllers')
      .filter((f) => !/^controllers\/(rutas|middlewares)\//.test(f))
      .flatMap((f) => {
        const lineas = fs.readFileSync(path.join(SRC, f), 'utf8').split(/\r?\n/);
        return lineas.flatMap((linea, i) => {
          const m = /^ {2}(?:public )?(\w+) = (?:async )?\(_?req\b/.exec(linea);
          if (!m) return [];
          const anterior = lineas[i - 1] ?? '';
          const decorado = /^\s*@(Get|Post|Put|Patch|Delete)\(.*\)\s*$/.test(anterior) || /^\s*\}\)\s*$/.test(anterior);
          const conPrefijo = lineas.some((l) => l.startsWith('@Controlador('));
          return decorado && conPrefijo ? [] : [`${f}: ${m[1]}`];
        });
      });
    expect(sinRuta, 'Estos manejadores no tienen ruta: @Get(…) encima y @Controlador(…) en la clase').toEqual([]);
  });

  it('los controladores no usan los repositorios ni la infraestructura: piden todo a su servicio', () => {
    const fuera = archivos('controllers').filter((f) => importsDe(f).some((i) => /^(repositories|infra)(\/|$)/.test(i)));
    expect(fuera, 'Estos controladores se saltan el servicio').toEqual([]);
  });

  it('la bolsa no conoce a ningún personaje: cada uno declara su poder en su archivo (PODERES_BOLSA)', () => {
    const texto = fs.readFileSync(path.join(SRC, 'models/botc/partida/Bolsa.ts'), 'utf8');
    const nombrados = [...PODERES_BOLSA.keys()].filter((id) => new RegExp(`['"\`]${id}['"\`]`).test(texto));
    expect(nombrados).toEqual([]);
  });

  it('el dominio no saca el azar de ningún sitio: se le pasa (models/botc/partida/azar, Azar)', () => {
    const fuera = archivos('models').filter((f) => /Math\.random|randomInt/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
    expect(fuera, 'Estos archivos sacan el azar por su cuenta: que lo reciban').toEqual([]);
  });

  it('las proyecciones del diario (también el resumen de las estadísticas) son funciones puras: solo leen el diario, sus valores y otras proyecciones', () => {
    const valores = ['diario', 'despertar', 'alineamiento', 'causasFin', 'tiposPartida', 'preguntaPartida', 'recordatorio'].map((v) => `models/botc/partida/${v}`);
    const fuera = archivos('models/botc/partida/proyecciones').filter((f) =>
      importsDe(f).some((i) => !valores.includes(i) && !i.startsWith('models/botc/partida/proyecciones/')),
    );
    expect(fuera, 'Estas proyecciones dependen de algo con estado').toEqual([]);
  });

  describe('el patrón repositorio', () => {
    /** Las clases exportadas de un archivo: su nombre, lo que implementan y sus métodos públicos (con cuántos parámetros). */
    const clasesDe = (archivo: string) => {
      const sf = ts.createSourceFile(archivo, fs.readFileSync(path.join(SRC, archivo), 'utf8'), ts.ScriptTarget.Latest, true);
      return sf.statements.filter(ts.isClassDeclaration).filter((c) => c.name && c.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)).map((c) => ({
        nombre: c.name!.text,
        extiende: c.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types.map((t) => t.expression.getText(sf)) ?? [],
        implementa: c.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ImplementsKeyword)?.types.map((t) => t.expression.getText(sf)) ?? [],
        metodos: c.members
          .filter((m): m is ts.MethodDeclaration => ts.isMethodDeclaration(m))
          .filter((m) => !m.modifiers?.some((x) => x.kind === ts.SyntaxKind.PrivateKeyword || x.kind === ts.SyntaxKind.ProtectedKeyword))
          .map((m) => ({ nombre: m.name.getText(sf), parametros: m.parameters.length })),
      }));
    };
    const repositorios = archivos('repositories').filter((f) => f !== 'repositories/BaseBDRepository.ts');
    const clases = repositorios.flatMap((f) => clasesDe(f).map((c) => ({ ...c, archivo: f }))).filter((c) => !c.extiende.includes('Error'));

    /** Lo que aún no cumple cada regla: cada tarea del cambio vacía su parte. */
    const PENDIENTES = {
      sinInterfaz: [
        'AlmacenIconosDisco', 'BolsasRecientesRepository', 'CodiceRepository', 'DjinnRepository', 'EstadisticasRepository',
        'IdiomaRepository', 'LibraryDocumentRepository', 'LibraryItemRepository', 'LibraryLinkRepository',
        'LibraryPovMatchRepository', 'LibraryRepository', 'MemoriaChatRepository',
        'NarradorJevRepository', 'PersonajeRepository', 'PlazaRepository',
        'SalaConfiguracionRepository',
        'SincronizacionRepository', 'ThreadRepository', 'TraduccionRepository', 'VillacuervosRepository',
      ],
      demasiadosParametros: [
        'LibraryDocumentRepository.createDocument', 'LibraryDocumentRepository.updateDocument', 'LibraryDocumentRepository.createVersion',
        'LibraryItemRepository.createSection', 'LibraryItemRepository.updateSection',
        'LibraryLinkRepository.createLink', 'LibraryLinkRepository.updateLink',
        'LibraryPovMatchRepository.createPovMatch', 'LibraryPovMatchRepository.updatePovMatch',
        'LibraryRepository.createSection', 'LibraryRepository.updateSection', 'LibraryRepository.createDocument',
        'LibraryRepository.updateDocument', 'LibraryRepository.createVersion', 'LibraryRepository.createLink',
        'LibraryRepository.updateLink', 'LibraryRepository.createPovMatch', 'LibraryRepository.updatePovMatch',
        'NarradorJevRepository.siONo', 'PlazaRepository.recordVote',
      ],
      usanOtroRepositorio: ['repositories/sqlite/web/biblioteca/LibraryRepository.ts', 'repositories/api/botc/narrador/NarradorJevRepository.ts'],
      malNombre: ['AlmacenIconosDisco'],
      // La fachada de la biblioteca no habla con la base: reparte entre los otros cuatro (se va en la tarea 4).
      fachadaEnSqlite: ['repositories/sqlite/web/biblioteca/LibraryRepository.ts'],
    };

    it('cada repositorio cumple su interfaz (interfaces/repositories/<web|botc>/<área>/IXRepository.ts)', () => {
      const interfaces = new Set(archivos('interfaces/repositories').map((f) => path.posix.basename(f, '.ts')));
      const tieneInterfaz = (c: (typeof clases)[number]) => c.implementa.some((i) => /^I\w+Repository$/.test(i) && interfaces.has(i));
      expect(clases.filter((c) => !tieneInterfaz(c)).map((c) => c.nombre).sort()).toEqual([...PENDIENTES.sinInterfaz].sort());
    });

    it('ningún método público de un repositorio tiene más de 3 parámetros: los que forman un registro van en un DTO', () => {
      const largos = clases.flatMap((c) => c.metodos.filter((m) => m.parametros > 3).map((m) => `${c.nombre}.${m.nombre}`));
      expect(largos.sort()).toEqual([...PENDIENTES.demasiadosParametros].sort());
    });

    it('un repositorio no usa otro repositorio: los coordina el servicio', () => {
      const permitido = (i: string) => i === 'repositories/BaseBDRepository';
      const fuera = repositorios.filter((f) => importsDe(f).some((i) => i.startsWith('repositories/') && !permitido(i)));
      expect(fuera.sort()).toEqual([...PENDIENTES.usanOtroRepositorio].sort());
    });

    it('los repositorios se llaman XRepository', () => {
      expect(clases.filter((c) => !c.nombre.endsWith('Repository')).map((c) => c.nombre).sort()).toEqual([...PENDIENTES.malNombre].sort());
    });

    it('los repositorios de base de datos (los que heredan de BaseBDRepository) son los de SQLite: están todos en repositories/sqlite, y allí no hay otros', () => {
      const deBD = clases.filter((c) => c.extiende.includes('BaseBDRepository')).map((c) => c.archivo);
      const enSqlite = clases
        .filter((c) => c.archivo.startsWith('repositories/sqlite/') && !PENDIENTES.fachadaEnSqlite.includes(c.archivo))
        .map((c) => c.archivo);
      expect(deBD.sort()).toEqual(enSqlite.sort());
      expect(deBD.length).toBeGreaterThan(0);
    });

    it('solo la base de los repositorios toma la conexión (database/conexionBD), y solo conoce su interfaz (IConexionBD)', () => {
      const fuera = ['models', 'services', 'controllers', 'repositories', 'views', 'infra']
        .flatMap(archivos)
        .filter((f) => f !== 'repositories/BaseBDRepository.ts' && importsDe(f).some((i) => i.startsWith('database/')));
      expect(fuera).toEqual([]);
    });

    it('el motor de la base de datos (SQLite) solo lo conoce database/', () => {
      const todos = fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'database').map((d) => d.name).flatMap(archivos);
      const fuera = todos.filter((f) => /from '(sqlite3?|pg|postgres)'/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
      expect(fuera, 'Estos usan el motor directamente: que usen IConexionBD').toEqual([]);
    });
  });

  it('el dominio no usa los servicios, los controladores, los repositorios ni la infraestructura', () => {
    const fuera = archivos('models').filter((f) => importsDe(f).some((i) => /^(services|controllers|repositories|infra)(\/|$)/.test(i)));
    expect(fuera).toEqual([]);
  });

  /**
   * El controlador crea su servicio; el servicio (el gestor) crea los repositorios y, con ellos,
   * los modelos; el modelo solo conoce las interfaces de los repositorios y en cada método les
   * hace como mucho una llamada. Así el modelo no sabe qué hay debajo (SQLite, una API, el disco).
   */
  describe('la capa modelo', () => {
    const fuente = (archivo: string) => ts.createSourceFile(archivo, fs.readFileSync(path.join(SRC, archivo), 'utf8'), ts.ScriptTarget.Latest, true);
    const clases = (archivo: string) => fuente(archivo).statements.filter(ts.isClassDeclaration);
    const esRepositorio = (texto = '') => /\b\w*Repository\b/.test(texto);
    const conModificador = (p: ts.ParameterDeclaration) => !!p.modifiers?.some((m) => m.kind !== ts.SyntaxKind.Decorator);

    /** Lo que aún guarda repositorios en el servicio: cada tarea del cambio 1 vacía su parte. */
    const SERVICIOS_CON_REPOSITORIOS = [
      'services/botc/catalogo/GuionService.ts',
      'services/botc/catalogo/RegistroSincronizacionesService.ts',
      'services/botc/catalogo/SincronizacionDjinnService.ts',
      'services/botc/catalogo/SincronizacionPersonajesService.ts',
      'services/botc/catalogo/SincronizacionTraduccionesService.ts',
      'services/botc/catalogo/TraduccionService.ts',
      'services/botc/estadisticas/EstadisticasService.ts',
      'services/botc/sala/ChatService.ts',
      'services/botc/sala/ImagenesSala.ts',
      'services/botc/sala/NarradorIAService.ts',
      'services/botc/sala/SalaConfiguracionService.ts',
      'services/comun/villacuervos/VillacuervosService.ts',
      'services/web/biblioteca/LibraryService.ts',
      'services/web/codice/CodiceService.ts',
      'services/web/hilos/ThreadService.ts',
      'services/web/plaza/AvisosPlazaService.ts',
      'services/web/plaza/PlazaService.ts',
    ];

    const modelos = archivos('models').filter((f) => /\/[A-Z]\w*Model\.ts$/.test(f));

    it('hay modelos, y cada uno recibe solo interfaces de repositorio (IXRepository)', () => {
      expect(modelos.length).toBeGreaterThan(0);
      const fuera = modelos.flatMap((f) =>
        clases(f).flatMap((c) => {
          const ctor = c.members.find(ts.isConstructorDeclaration);
          return (ctor?.parameters ?? []).filter((p) => !/^I\w+Repository$/.test(p.type?.getText() ?? '')).map((p) => `${f}: ${p.name.getText()}`);
        }),
      );
      expect(fuera).toEqual([]);
    });

    it('cada método de un modelo hace como mucho una llamada a un repositorio', () => {
      const fuera = modelos.flatMap((f) =>
        clases(f).flatMap((c) => {
          const repos = new Set((c.members.find(ts.isConstructorDeclaration)?.parameters ?? []).map((p) => p.name.getText()));
          return c.members.filter(ts.isMethodDeclaration).flatMap((m) => {
            let llamadas = 0;
            const visitar = (n: ts.Node): void => {
              if (
                ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) &&
                ts.isPropertyAccessExpression(n.expression.expression) &&
                n.expression.expression.expression.kind === ts.SyntaxKind.ThisKeyword &&
                repos.has(n.expression.expression.name.text)
              ) llamadas++;
              ts.forEachChild(n, visitar);
            };
            visitar(m);
            return llamadas > 1 ? [`${c.name?.text}.${m.name.getText()}`] : [];
          });
        }),
      );
      expect(fuera).toEqual([]);
    });

    it('los servicios no guardan repositorios: con ellos construyen sus modelos', () => {
      const deRepositorio = (n: ts.PropertyDeclaration | ts.ParameterDeclaration) =>
        esRepositorio(n.type?.getText()) || /new \w*Repository\(/.test(n.initializer?.getText() ?? '');
      const guardaRepositorio = (m: ts.ClassElement) =>
        (ts.isPropertyDeclaration(m) && deRepositorio(m)) ||
        (ts.isConstructorDeclaration(m) && m.parameters.some((p) => conModificador(p) && deRepositorio(p)));
      const guardan = archivos('services').filter((f) => clases(f).some((c) => c.members.some(guardaRepositorio)));
      expect(guardan.sort()).toEqual([...SERVICIOS_CON_REPOSITORIOS].sort());
    });

    /** Lo que aún crea repositorios fuera de los servicios (las semillas de arranque). */
    const CREAN_REPOSITORIOS = ['tareas.ts'];

    it('solo los servicios crean repositorios (new XRepository)', () => {
      const crean = fs.readdirSync(SRC, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !['services', 'repositories'].includes(d.name)).map((d) => d.name).flatMap(archivos)
        .concat(['index.ts', 'tareas.ts', 'routes.ts'].filter((f) => fs.existsSync(path.join(SRC, f))))
        .filter((f) => /new \w*Repository\(/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
      expect(crean.sort()).toEqual([...CREAN_REPOSITORIOS].sort());
    });
  });

  /**
   * Cada capa se reparte en dos áreas raíz: web (la web de La Secta) y botc (Clocktower online),
   * y lo que usan las dos va en comun. Así, separar los dos backends será mover las carpetas web
   * y botc de cada capa. Lo que queda en la lista son los cables que habrá que cortar entonces.
   */
  describe('web y botc', () => {
    const CAPAS = ['controllers', 'services', 'models', 'interfaces', 'dto', 'repositories'];
    const area = (f: string) => /^(?:[^/]+\/)*?(web|botc)\//.exec(f)?.[1];
    const PENDIENTES_CRUCES = [
      'controllers/web/usuarios/UsuarioController.ts -> services/botc/estadisticas/EstadisticasService',
      'services/botc/sala/dependenciasSala.ts -> repositories/sqlite/web/usuarios/UserRepository',
      'services/botc/sala/dependenciasSala.ts -> services/web/biblioteca/LibraryService',
    ];

    it('nada de web importa de botc, ni al revés', () => {
      const cruces = CAPAS.flatMap(archivos).flatMap((f) => {
        const propia = area(f);
        if (!propia || f.startsWith('views/')) return [];
        return importsDe(f)
          .filter((i) => CAPAS.some((c) => i.startsWith(`${c}/`)) && area(i) && area(i) !== propia)
          .map((i) => `${f} -> ${i}`);
      });
      expect(cruces.sort()).toEqual([...PENDIENTES_CRUCES].sort());
    });

    it('en cada capa solo hay web, botc y comun (y lo transversal que ya estaba: middlewares, rutas, la base de los repositorios)', () => {
      const PERMITIDAS: Record<string, string[]> = {
        controllers: ['web', 'botc', 'middlewares', 'rutas'],
        services: ['web', 'botc', 'comun'],
        models: ['web', 'botc', 'comun'],
        dto: ['web', 'botc', 'database'],
        'interfaces/repositories': ['web', 'botc', 'comun'],
        'repositories/sqlite': ['web', 'botc'],
        'repositories/memoria': ['web', 'botc'],
        'repositories/disco': ['web', 'botc', 'comun'],
        'repositories/api': ['web', 'botc', 'comun'],
      };
      const fuera = Object.entries(PERMITIDAS).flatMap(([capa, dentro]) =>
        archivos(capa).filter((f) => !dentro.includes(f.slice(capa.length + 1).split('/')[0])),
      );
      expect(fuera).toEqual([]);
    });
  });
});
