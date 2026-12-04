/// <reference types="node" />
/**
 * Genera los esquemas JSON de los tipos que nombran las rutas (cuerpo y respuesta
 * de los decoradores @Get, @Post…) para la documentación OpenAPI:
 *
 *   npm run docs:esquemas
 *
 * Los busca por su nombre en src/ y los deja en
 * src/controllers/rutas/esquemas.generated.json (test/rutas.test.ts comprueba que
 * están al día).
 */
import fs from 'fs';
import path from 'path';
import { createGenerator } from 'ts-json-schema-generator';

const RAIZ = path.resolve(__dirname, '..');
const CONTROLADORES = path.join(RAIZ, 'src/controllers');
const SALIDA = path.join(CONTROLADORES, 'rutas/esquemas.generated.json');

/** Los tipos que nombran los decoradores de los controladores (sin los [] de las listas). */
export function tiposNombrados(): string[] {
  const tipos = new Set<string>();
  const archivos = fs.readdirSync(CONTROLADORES, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.startsWith('rutas'));
  for (const archivo of archivos) {
    const texto = fs.readFileSync(path.join(CONTROLADORES, archivo), 'utf8');
    for (const [, tipo] of texto.matchAll(/\b(?:cuerpo|respuesta): '(\w+)(?:\[\])?'/g)) tipos.add(tipo);
  }
  return [...tipos].sort();
}

type Esquema = Record<string, unknown>;

/** Los esquemas de esos tipos y de los que usan, por nombre, con las referencias como las quiere OpenAPI. */
export function generarEsquemas(): Record<string, Esquema> {
  const generador = createGenerator({
    path: path.join(RAIZ, 'src/**/*.ts'),
    tsconfig: path.join(RAIZ, 'tsconfig.json'),
    skipTypeCheck: true,
    expose: 'export',
    topRef: false,
    jsDoc: 'extended',
    additionalProperties: true,
  });
  const definiciones: Record<string, Esquema> = {};
  for (const tipo of tiposNombrados()) {
    const { definitions = {}, $schema: _, ...propio } = generador.createSchema(tipo) as Esquema & {
      definitions?: Record<string, Esquema>;
    };
    Object.assign(definiciones, definitions, { [tipo]: propio });
  }
  const ordenado = Object.fromEntries(Object.keys(definiciones).sort().map((k) => [k, definiciones[k]]));
  return JSON.parse(
    JSON.stringify(ordenado).replace(/"#\/definitions\/([^"]+)"/g, (_m, nombre: string) => `"#/components/schemas/${nombre}"`),
  );
}

if (require.main === module) {
  fs.writeFileSync(SALIDA, JSON.stringify(generarEsquemas(), null, 2) + '\n');
  console.log(`Esquemas de ${tiposNombrados().length} tipos en ${path.relative(RAIZ, SALIDA)}`);
}
