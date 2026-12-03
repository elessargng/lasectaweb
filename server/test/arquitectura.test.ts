import fs from 'fs';
import path from 'path';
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

  it('en dto solo hay Dto, en interfaces solo interfaces y en tipos solo types: uno por archivo, que se llama como él, con sus constantes', () => {
    const propio = (f: string) => path.posix.basename(f, '.ts');
    /** La declaración del archivo (sin contar sus constantes), o null si no hay justo una. */
    const declaracion = (f: string) => {
      const d = [...fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/^export (interface|type|class|enum) (\w+)/gm)];
      return d.length === 1 && d[0][2] === propio(f) ? { clase: d[0][1], nombre: d[0][2] } : null;
    };
    const mal = [
      ...archivos('views/dto').filter((f) => declaracion(f)?.clase !== 'interface' || !propio(f).endsWith('Dto')),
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

  it('el dominio no usa los servicios, los controladores, los repositorios ni la infraestructura', () => {
    const fuera = archivos('models').filter((f) => importsDe(f).some((i) => /^(services|controllers|repositories|infra)(\/|$)/.test(i)));
    expect(fuera).toEqual([]);
  });
});
