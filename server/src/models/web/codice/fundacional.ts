import type { NuevaNormaDto } from '../../../dto/web/codice/NuevaNormaDto';

/** Una norma del Códice anterior a La Plaza, como viene en la semilla. */
export interface ArticuloFundacional {
  reference: string;
  body: string;
  bullets?: string[];
  position: number;
}

/** Una sección del Códice anterior a La Plaza, con sus normas. */
export interface SeccionFundacional {
  number: number;
  title: string;
  icon?: string | null;
  position: number;
  articles: ArticuloFundacional[];
}

/** El texto de una norma: el cuerpo y sus condiciones. */
export interface TextoNorma {
  body: string;
  bullets: string[];
}

/**
 * Texto original de las normas fundacionales, por referencia.
 *
 * Esas normas no tienen votación que las respalde, así que el ancla es el
 * fichero del repositorio del que se cargaron: está bajo control de versiones y
 * cualquier cambio en él queda a la vista.
 */
export function textosFundacionales(semilla: SeccionFundacional[]): Map<string, TextoNorma> {
  return new Map(
    semilla.flatMap((seccion) => seccion.articles.map((a) => [a.reference, { body: a.body, bullets: a.bullets ?? [] }] as const))
  );
}

/** La sección tal como se guarda. */
export function seccionNueva(seccion: SeccionFundacional) {
  return { number: seccion.number, title: seccion.title, icon: seccion.icon ?? undefined, position: seccion.position };
}

/**
 * Una norma fundacional tal como se guarda. Sus normas son anteriores a La Plaza
 * y no se votaron: su primera versión se marca como 'fundacional', sin votación.
 */
export function normaFundacional(articulo: ArticuloFundacional, sectionId: string): NuevaNormaDto {
  return {
    sectionId,
    reference: articulo.reference,
    // Todo el Códice heredado son normas permanentes, es decir edictos. Los
    // acuerdos puntuales nacen ya en La Plaza.
    kind: 'edicto',
    position: articulo.position,
    body: articulo.body,
    bullets: articulo.bullets ?? [],
    origin: 'fundacional',
    changeNote: 'Norma vigente desde antes de La Plaza.'
  };
}
