import fs from 'fs';
import path from 'path';
import ts from 'typescript';

/**
 * Mide el código para los tests de arquitectura de los servidores (las reglas, en
 * reglasDeTamano.ts): las líneas de cada clase y de cada función, desde la firma (o
 * su decorador) hasta la llave de cierre, sin los comentarios de delante; los
 * parámetros de cada función (un objeto, desestructurado o no, es uno), y las líneas
 * de código fuera de las clases. Una función dentro de otra se mide sola y como
 * parte de la de fuera.
 */

/** Una clase o una función: su archivo, su nombre (Clase.metodo, funcion o «(anónima)»), sus líneas y sus parámetros. */
export interface Medida {
  archivo: string;
  nombre: string;
  lineas: number;
  parametros: number;
}

/** Lo medido de un archivo; `codigoSuelto`: las líneas fuera de las clases (sin imports ni tipos). */
export interface MedidasArchivo {
  archivo: string;
  clases: Medida[];
  funciones: Medida[];
  codigoSuelto: number;
}

/** Lo que no es código suelto: los imports, las clases y las declaraciones de tipos. */
const NO_SUELTO = new Set([
  ts.SyntaxKind.ImportDeclaration,
  ts.SyntaxKind.ClassDeclaration,
  ts.SyntaxKind.InterfaceDeclaration,
  ts.SyntaxKind.TypeAliasDeclaration,
  ts.SyntaxKind.ExportDeclaration,
]);

/** Lo que cuenta como función: funciones, métodos, constructores, getters y setters, flechas y expresiones function. */
const FUNCIONES = new Set([
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.MethodDeclaration,
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.FunctionExpression,
  ts.SyntaxKind.Constructor,
  ts.SyntaxKind.GetAccessor,
  ts.SyntaxKind.SetAccessor,
]);

type Funcion = ts.FunctionLikeDeclaration;

/** «archivo:nombre», para nombrar una clase o una función en las listas de los tests. */
export const clave = (m: Medida): string => `${m.archivo}:${m.nombre}`;

/** Los .ts de una carpeta (y sus subcarpetas), con la ruta relativa a ella y con «/». */
export function archivosTs(raiz: string): string[] {
  return fs
    .readdirSync(raiz, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
    .map((f) => f.split(path.sep).join('/'));
}

/** Lo medido de todos los .ts de una carpeta. */
export function medir(raiz: string): MedidasArchivo[] {
  return archivosTs(raiz).map((archivo) => medirArchivo(raiz, archivo));
}

/** Lo medido de un archivo (con la ruta relativa a `raiz`). */
export function medirArchivo(raiz: string, archivo: string): MedidasArchivo {
  const texto = fs.readFileSync(path.join(raiz, archivo), 'utf8');
  const fuente = ts.createSourceFile(archivo, texto, ts.ScriptTarget.Latest, true);
  const medidas: MedidasArchivo = { archivo, clases: [], funciones: [], codigoSuelto: codigoSuelto(fuente) };
  recorrer(fuente, (nodo) => apuntar(medidas, fuente, nodo));
  return medidas;
}

/** Recorre todos los nodos del árbol. */
function recorrer(nodo: ts.Node, visitar: (nodo: ts.Node) => void): void {
  visitar(nodo);
  ts.forEachChild(nodo, (hijo) => recorrer(hijo, visitar));
}

/** Si el nodo es una clase o una función con cuerpo, la apunta. */
function apuntar(medidas: MedidasArchivo, fuente: ts.SourceFile, nodo: ts.Node): void {
  if (ts.isClassLike(nodo)) {
    medidas.clases.push(medida(medidas.archivo, fuente, nodo, nodo.name?.text ?? '(anónima)'));
  } else if (esFuncion(nodo) && nodo.body) {
    medidas.funciones.push(medida(medidas.archivo, fuente, nodo, nombreDeFuncion(fuente, nodo)));
  }
}

function esFuncion(nodo: ts.Node): nodo is Funcion {
  return FUNCIONES.has(nodo.kind);
}

/** La medida de una clase o una función. */
function medida(archivo: string, fuente: ts.SourceFile, nodo: ts.Node, nombre: string): Medida {
  const parametros = esFuncion(nodo) ? nodo.parameters.length : 0;
  return { archivo, nombre, lineas: lineas(fuente, nodo), parametros };
}

/** Cuántas líneas ocupa un nodo (sin los comentarios de delante). */
function lineas(fuente: ts.SourceFile, nodo: ts.Node): number {
  const linea = (pos: number) => fuente.getLineAndCharacterOfPosition(pos).line;
  return linea(nodo.getEnd()) - linea(nodo.getStart(fuente)) + 1;
}

/** «Clase.nombre» o «nombre»: el suyo, el de la variable o propiedad que la guarda, o «(anónima)». */
function nombreDeFuncion(fuente: ts.SourceFile, nodo: Funcion): string {
  const clase = claseDe(nodo);
  return clase ? `${clase}.${nombrePropio(fuente, nodo)}` : nombrePropio(fuente, nodo);
}

function nombrePropio(fuente: ts.SourceFile, nodo: Funcion): string {
  if (ts.isConstructorDeclaration(nodo)) return 'constructor';
  if (nodo.name) return nodo.name.getText(fuente);
  const padre = nodo.parent;
  const conNombre = ts.isVariableDeclaration(padre) || ts.isPropertyDeclaration(padre) || ts.isPropertyAssignment(padre);
  return conNombre ? padre.name.getText(fuente) : '(anónima)';
}

/** El nombre de la clase en la que está, si está en una. */
function claseDe(nodo: ts.Node): string | null {
  for (let padre = nodo.parent; padre; padre = padre.parent) {
    if (ts.isClassLike(padre)) return padre.name?.text ?? '(anónima)';
  }
  return null;
}

/** Las líneas de código fuera de las clases (sin imports ni declaraciones de tipos). */
function codigoSuelto(fuente: ts.SourceFile): number {
  return fuente.statements
    .filter((s) => !NO_SUELTO.has(s.kind))
    .reduce((total, s) => total + lineas(fuente, s), 0);
}
