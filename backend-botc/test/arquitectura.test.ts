import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { PODERES_BOLSA } from '../src/models/personajes';
import { medir } from '@lasecta/backend-comun/pruebas/medidas';
import { clasesLargas, codigoSueltoLargo, funcionesLargas, justificacionesMal, muchosParametros } from '@lasecta/backend-comun/pruebas/reglasDeTamano';
import { JUSTIFICADAS, PENDIENTES } from './arquitectura.pendientes';

/**
 * Las capas del servidor de Clocktower online y quién puede usar a quién. El dominio (models) y los casos
 * de uso (services) no saben cómo se envían las cosas. Lo que ve cada uno de la sala (los Dto
 * del estado) lo montan los servicios (VistaPartida, VistaChat), no el dominio; los controladores
 * solo lo mandan (por HTTP o, la sala, por socket.io: DifusorSocketIo).
 */

const SRC = path.resolve(__dirname, '../src');

/** Los archivos .ts de una carpeta de src, con su ruta relativa a src. */
function archivos(carpeta: string): string[] {
  const dir = path.join(SRC, carpeta);
  if (!fs.existsSync(dir)) return [];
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

/** Lo que ve cada uno de la sala: los Dto que montan VistaPartida y VistaChat. */
const VISTAS = ['services/sala/VistaPartida.ts', 'services/sala/VistaChat.ts'];
const DTO_DE_LA_SALA = new Set(VISTAS.flatMap(importsDe).filter((i) => i.startsWith('dto/')));

describe('arquitectura', () => {
  it('el dominio no usa los Dto de lo que ve cada uno de la sala: los montan los servicios (VistaPartida, VistaChat)', () => {
    expect(VISTAS.every((f) => fs.existsSync(path.join(SRC, f)))).toBe(true);
    const fuera = archivos('models').filter((f) => importsDe(f).some((i) => DTO_DE_LA_SALA.has(i)));
    expect(fuera, 'Estos modelos usan un Dto de la sala: que lo monte el servicio').toEqual([]);
  });

  it('en dto solo hay Dto (interfaces, o types si son uniones) y en interfaces solo interfaces (las de los repositorios, IXRepository): uno por archivo, que se llama como él', () => {
    const propio = (f: string) => path.posix.basename(f, '.ts');
    /** La declaración del archivo (sin contar sus constantes), o null si no hay justo una. */
    const declaracion = (f: string) => {
      const d = [...fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/^export (interface|type|class|enum) (\w+)/gm)];
      return d.length === 1 && d[0][2] === propio(f) ? { clase: d[0][1], nombre: d[0][2] } : null;
    };
    const mal = [
      ...archivos('dto').filter((f) => !['interface', 'type'].includes(declaracion(f)?.clase ?? '') || !propio(f).endsWith('Dto')),
      ...archivos('interfaces/repositories').filter((f) => declaracion(f)?.clase !== 'interface' || !/^I\w+Repository$/.test(propio(f))),
      ...archivos('interfaces/database').filter((f) => declaracion(f)?.clase !== 'interface' || !/^I\w+$/.test(propio(f))),
    ];
    expect(mal).toEqual([]);
  });

  it('los contratos de los repositorios hablan en Dto: del dominio solo toman listas de valores (Genero, TipoPersonaje)', () => {
    const valores = ['models/catalogo/Genero', 'models/catalogo/TipoPersonaje'];
    const fuera = archivos('interfaces/repositories').filter((f) =>
      importsDe(f).some((i) => i.startsWith('models/') && !valores.includes(i)),
    );
    expect(fuera, 'Estos contratos usan un tipo del modelo: que usen un Dto').toEqual([]);
  });

  it('los servicios y los controladores no conocen a ningún personaje: usan la lista de models/personajes', () => {
    const comunes = ['models/personajes', 'models/personajes/DeclaracionDia', 'models/personajes/idPersonaje'];
    const fuera = ['services', 'controllers'].flatMap(archivos).filter((f) =>
      importsDe(f).some((i) => i.startsWith('models/personajes') && !comunes.includes(i)),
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

  it('los controladores no usan los modelos ni los repositorios: piden todo a su servicio (lo que le pasan, en dto)', () => {
    const fuera = archivos('controllers').filter((f) => importsDe(f).some((i) => /^(models|repositories)(\/|$)/.test(i)));
    expect(fuera, 'Estos controladores se saltan el servicio').toEqual([]);
  });

  it('la bolsa no conoce a ningún personaje: cada uno declara su poder en su archivo (PODERES_BOLSA)', () => {
    const texto = fs.readFileSync(path.join(SRC, 'models/partida/Bolsa.ts'), 'utf8');
    const nombrados = [...PODERES_BOLSA.keys()].filter((id) => new RegExp(`['"\`]${id}['"\`]`).test(texto));
    expect(nombrados).toEqual([]);
  });

  it('el dominio no saca el azar de ningún sitio: se le pasa (models/partida/azar, Azar)', () => {
    const fuera = archivos('models').filter((f) => /Math\.random|randomInt/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
    expect(fuera, 'Estos archivos sacan el azar por su cuenta: que lo reciban').toEqual([]);
  });

  it('las proyecciones del diario (también el resumen de las estadísticas) son funciones puras: solo leen el diario, sus valores y otras proyecciones', () => {
    const valores = ['diario', 'despertar', 'alineamiento', 'causasFin', 'tiposPartida', 'preguntaPartida', 'recordatorio'].map((v) => `models/partida/${v}`);
    const fuera = archivos('models/partida/proyecciones').filter((f) =>
      importsDe(f).some((i) => !valores.includes(i) && !i.startsWith('models/partida/proyecciones/')),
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
    /** Las bases de las que heredan los repositorios (BaseBDRepository, BaseVillacuervosRepository): no son repositorios. */
    const esBase = (f: string) => /(^|\/)Base\w*Repository(\.ts)?$/.test(f);
    /** Las clases XConsultas (el SQL de un repositorio) y XFilas (de fila a DTO) viven a su lado, pero no son repositorios. */
    const esConsultas = (f: string) => /(Consultas|Filas)(\.ts)?$/.test(f);
    const repositorios = archivos('repositories').filter((f) => !esBase(f) && !esConsultas(f));
    const clases = repositorios.flatMap((f) => clasesDe(f).map((c) => ({ ...c, archivo: f }))).filter((c) => !c.extiende.includes('Error'));

    /** Lo que aún no cumple cada regla (si algún cambio lo necesita, que lo apunte aquí). */
    const PENDIENTES = {
      sinInterfaz: [] as string[],
      demasiadosParametros: [] as string[],
      usanOtroRepositorio: [] as string[],
      malNombre: [] as string[],
    };

    it('cada repositorio cumple su interfaz (interfaces/repositories/<área>/IXRepository.ts)', () => {
      const interfaces = new Set(archivos('interfaces/repositories').map((f) => path.posix.basename(f, '.ts')));
      const tieneInterfaz = (c: (typeof clases)[number]) => c.implementa.some((i) => /^I\w+Repository$/.test(i) && interfaces.has(i));
      expect(clases.filter((c) => !tieneInterfaz(c)).map((c) => c.nombre).sort()).toEqual([...PENDIENTES.sinInterfaz].sort());
    });

    it('ningún método público de un repositorio tiene más de 3 parámetros: los que forman un registro van en un DTO', () => {
      const largos = clases.flatMap((c) => c.metodos.filter((m) => m.parametros > 3).map((m) => `${c.nombre}.${m.nombre}`));
      expect(largos.sort()).toEqual([...PENDIENTES.demasiadosParametros].sort());
    });

    it('un repositorio no usa otro repositorio (sí la base de la que hereda): los coordina el servicio', () => {
      const permitido = (i: string) => esBase(i) || esConsultas(i);
      const fuera = repositorios.filter((f) => importsDe(f).some((i) => i.startsWith('repositories/') && !permitido(i)));
      expect(fuera.sort()).toEqual([...PENDIENTES.usanOtroRepositorio].sort());
    });

    it('los repositorios se llaman XRepository', () => {
      expect(clases.filter((c) => !c.nombre.endsWith('Repository')).map((c) => c.nombre).sort()).toEqual([...PENDIENTES.malNombre].sort());
    });

    it('los repositorios de base de datos (los que heredan de BaseBDRepository) son los de SQLite: están todos en repositories/sqlite, y allí no hay otros', () => {
      const deBD = clases.filter((c) => c.extiende.includes('BaseBDRepository')).map((c) => c.archivo);
      const enSqlite = clases.filter((c) => c.archivo.startsWith('repositories/sqlite/')).map((c) => c.archivo);
      expect(deBD.sort()).toEqual(enSqlite.sort());
      expect(deBD.length).toBeGreaterThan(0);
    });

    it('solo la base de los repositorios toma la conexión (database/conexionBD), y solo conoce su interfaz (IConexionBD)', () => {
      const fuera = ['models', 'services', 'controllers', 'repositories', 'config']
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

  it('el dominio no usa los servicios, los controladores, los repositorios ni la configuración (lo que necesita del entorno se lo pasan)', () => {
    const fuera = archivos('models').filter((f) => importsDe(f).some((i) => /^(services|controllers|repositories|config)(\/|$)/.test(i)));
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

    /** Lo que aún guarda repositorios en el servicio (si algún cambio lo necesita, que lo apunte aquí). */
    const SERVICIOS_CON_REPOSITORIOS = [] as string[];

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

    it('las reglas del modelo no conocen ni las interfaces de los repositorios: solo las clases XModel', () => {
      const fuera = archivos('models').filter((f) => !modelos.includes(f) && importsDe(f).some((i) => i.startsWith('interfaces/repositories/')));
      expect(fuera, 'Estas reglas usan un repositorio: que lo haga su XModel').toEqual([]);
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

    /** Lo que aún crea repositorios fuera de los servicios (si algún cambio lo necesita, que lo apunte aquí). */
    const CREAN_REPOSITORIOS: string[] = [];

    it('solo los servicios crean repositorios (new XRepository)', () => {
      const crean = fs.readdirSync(SRC, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !['services', 'repositories'].includes(d.name)).map((d) => d.name).flatMap(archivos)
        .concat(['index.ts', 'tareas.ts', 'routes.ts'].filter((f) => fs.existsSync(path.join(SRC, f))))
        .filter((f) => /new \w*Repository\(/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
      expect(crean.sort()).toEqual([...CREAN_REPOSITORIOS].sort());
    });
  });

  it('en src solo hay capas (controllers, services, models, dto, interfaces, repositories), la base de datos (database) y la configuración (config): no hay «infra» ni «views»', () => {
    const carpetas = fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(carpetas).toEqual(["config","controllers","database","dto","interfaces","models","repositories","services"]);
  });

  /**
   * La web y Clocktower online son dos servidores: lo que uno necesita del otro lo pide
   * por su API, y lo que comparten está en el paquete común (@lasecta/backend-comun).
   */
  it('el servidor solo usa lo suyo (src) y el paquete común: nada de la web (backend-web)', () => {
    const todos = fs.readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.ts'))
      .map((f) => f.split(path.sep).join('/'));
    const fuera = todos.flatMap((f) => {
      const texto = fs.readFileSync(path.join(SRC, f), 'utf8');
      const salen = importsDe(f).filter((i) => i.startsWith('../'));
      const paquetes = [...texto.matchAll(/(?:from|import)\s*\(?\s*'(@lasecta\/[^/']+)/g)].map((m) => m[1]).filter((p) => p !== '@lasecta/backend-comun');
      return [...salen, ...paquetes].map((i) => `${f} -> ${i}`);
    });
    expect(fuera).toEqual([]);
  });
});

/**
 * Las reglas de tamaño y responsabilidad (2026-12-15): clases de 100 líneas como
 * mucho (si pasa, hace más de una cosa), funciones de 10 (en controladores,
 * repositorios y base de datos, alguna más larga justificada en JUSTIFICADAS) y de
 * 4 parámetros, no más de 100 líneas de código fuera de las clases por archivo, un
 * servicio no usa otro (sí clases comunes), el modelo no lee el entorno y el SQL va
 * en clases XConsultas. Lo que aún no cumple está en arquitectura.pendientes.ts: la
 * lista solo puede menguar.
 */
describe('tamaño y responsabilidad', () => {
  const medidas = medir(SRC);
  const leer = (f: string) => fs.readFileSync(path.join(SRC, f), 'utf8');
  const todos = fs.readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => f.split(path.sep).join('/'));

  it('ninguna clase pasa de 100 líneas', () => {
    expect(clasesLargas(medidas), 'Parte la clase por responsabilidades (o quítala de PENDIENTES si ya cumple)').toEqual([...PENDIENTES.clasesLargas].sort());
  });

  it('ningún archivo tiene más de 100 líneas de código fuera de las clases (sin contar dto ni interfaces, ni database: sus migraciones aplicadas no se tocan)', () => {
    expect(codigoSueltoLargo(medidas, ['dto', 'interfaces', 'database']), 'Agrupa esas funciones en clases de una sola responsabilidad').toEqual([...PENDIENTES.codigoSuelto].sort());
  });

  it('ninguna función tiene más de 4 parámetros (un objeto cuenta como uno)', () => {
    expect(muchosParametros(medidas)).toEqual([...PENDIENTES.muchosParametros].sort());
  });

  it('ninguna función pasa de 10 líneas, salvo las justificadas', () => {
    expect(funcionesLargas(medidas, JUSTIFICADAS), 'Pártela (o, si es de un controlador o un repositorio, justifícala)').toEqual(PENDIENTES.funcionesLargas);
  });

  it('las funciones justificadas tienen motivo, son de controllers, repositories o database y siguen siendo largas', () => {
    expect(justificacionesMal(medidas, JUSTIFICADAS, ['controllers', 'repositories', 'database'])).toEqual([]);
  });

  it('un servicio no usa otro servicio (sí clases comunes)', () => {
    const usan = archivos('services').filter((f) => importsDe(f).some((i) => i.startsWith('services/') && /Service$/.test(i)));
    expect(usan.sort()).toEqual([...PENDIENTES.serviciosQueUsanServicios].sort());
  });

  it('el modelo no lee el entorno (process.env): se le pasa lo que necesita', () => {
    const leen = archivos('models').filter((f) => /process\.env/.test(leer(f)));
    expect(leen.sort()).toEqual([...PENDIENTES.modelosQueLeenElEntorno].sort());
  });

  it('el SQL solo está en las clases XConsultas (y en database)', () => {
    const sql = /\b(SELECT\s|INSERT\s+(OR\s+\w+\s+)?INTO\b|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\b)/;
    const fuera = todos.filter((f) => !f.startsWith('database/') && !/Consultas\.ts$/.test(f) && sql.test(leer(f)));
    expect(fuera.sort()).toEqual([...PENDIENTES.sqlFueraDeConsultas].sort());
  });
});
