/**
 * Los copos fractales del efecto «coposFractales» (ver CapaEfectos): cristales de
 * nieve de seis brazos, cada brazo con ramas que a su vez echan ramas (a 60°, como los
 * de verdad). Como los sellos de las runas, cada copo se dibuja una sola vez (por color
 * y variante) en dos imágenes, los brazos y el núcleo (un copo de Koch), que
 * CapaEfectos hace girar en sentidos contrarios.
 */

/** Cuántos copos distintos hay. */
export const VARIANTES_CRISTAL = 4;

/** El lado en px de cada imagen (se dibuja a este tamaño y se escala al pintarla). */
const LADO = 256;
/** Dónde acaban los brazos y dónde empiezan (fuera del núcleo). */
const RADIO = 118;
const RADIO_NUCLEO = 30;

/** Cómo se ramifica cada copo: en qué puntos del brazo salen ramas, de qué largo y cuántos niveles. */
interface Ramificacion {
  niveles: number;
  /** Puntos del brazo (0 la base, 1 la punta) de los que salen dos ramas, una a cada lado. */
  puntos: number[];
  /** Largo de cada rama, por lo que le queda al brazo desde ese punto. */
  factor: number;
  /** Ángulo de las ramas (rad). */
  angulo: number;
  /** Una placa hexagonal en la punta de cada brazo (px de radio), o nada. */
  placa?: number;
}

const RAMIFICACIONES: Ramificacion[] = [
  // El clásico: tres pares de ramas que vuelven a ramificarse
  { niveles: 3, puntos: [0.3, 0.55, 0.78], factor: 0.55, angulo: Math.PI / 3 },
  // De helecho: muchas ramas cortas
  { niveles: 2, puntos: [0.18, 0.32, 0.46, 0.6, 0.74, 0.86], factor: 0.38, angulo: Math.PI / 3 },
  // En Y: una sola horquilla que se repite
  { niveles: 4, puntos: [0.5], factor: 0.8, angulo: Math.PI / 3.4 },
  // Con placas: dos pares de ramas y un hexágono en cada punta
  { niveles: 2, puntos: [0.4, 0.68], factor: 0.5, angulo: Math.PI / 3, placa: 9 },
];

/** Un brazo (o una rama) de `largo` hacia arriba desde (0, 0), con sus ramas. */
function rama(g: CanvasRenderingContext2D, largo: number, nivel: number, r: Ramificacion, tramos: Path2D[]) {
  const camino = tramos[Math.min(nivel, tramos.length - 1)];
  const m = g.getTransform();
  const a = m.transformPoint(new DOMPoint(0, 0));
  const b = m.transformPoint(new DOMPoint(0, -largo));
  camino.moveTo(a.x, a.y);
  camino.lineTo(b.x, b.y);
  if (nivel <= 0) return;
  for (const t of r.puntos) {
    const resto = largo * (1 - t) * r.factor;
    if (resto < 3) continue;
    for (const lado of [-1, 1]) {
      g.save();
      g.translate(0, -largo * t);
      g.rotate(lado * r.angulo);
      rama(g, resto, nivel - 1, r, tramos);
      g.restore();
    }
  }
}

/** Un hexágono de radio `radio` centrado en (x, y). */
function hexagono(camino: Path2D, x: number, y: number, radio: number) {
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    if (i === 0) camino.moveTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
    else camino.lineTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
  }
}

/** El contorno de Koch de un lado (de a a b), con `nivel` pasos. */
function koch(camino: Path2D, ax: number, ay: number, bx: number, by: number, nivel: number) {
  if (nivel === 0) {
    camino.lineTo(bx, by);
    return;
  }
  const dx = (bx - ax) / 3;
  const dy = (by - ay) / 3;
  const px = ax + dx;
  const py = ay + dy;
  const qx = ax + 2 * dx;
  const qy = ay + 2 * dy;
  // El pico, hacia fuera (el triángulo se recorre en el sentido de las agujas del reloj)
  const cx = px + dx * Math.cos(-Math.PI / 3) - dy * Math.sin(-Math.PI / 3);
  const cy = py + dx * Math.sin(-Math.PI / 3) + dy * Math.cos(-Math.PI / 3);
  koch(camino, ax, ay, px, py, nivel - 1);
  koch(camino, px, py, cx, cy, nivel - 1);
  koch(camino, cx, cy, qx, qy, nivel - 1);
  koch(camino, qx, qy, bx, by, nivel - 1);
}

const cristales = new Map<string, HTMLCanvasElement>();

/** Los brazos (`fuera`) o el núcleo (`dentro`) de un copo, de ese color y variante. */
export function cristal(color: string, variante: number, parte: 'fuera' | 'dentro'): HTMLCanvasElement {
  const clave = `${color}:${variante}:${parte}`;
  const hecho = cristales.get(clave);
  if (hecho) return hecho;
  const c = document.createElement('canvas');
  c.width = c.height = LADO;
  const g = c.getContext('2d')!;
  g.translate(LADO / 2, LADO / 2);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Un halo suave del mismo color: brilla sin gastar nada al pintarlo después
  g.shadowColor = color;
  g.shadowBlur = 5;
  const r = RAMIFICACIONES[variante % RAMIFICACIONES.length];

  if (parte === 'fuera') {
    // Los seis brazos; cada nivel de ramas, más fino que el anterior (un camino por nivel)
    const tramos = Array.from({ length: r.niveles + 1 }, () => new Path2D());
    const placas = new Path2D();
    // Con placas, el brazo es más corto: la placa (en su punta) también cabe en la imagen
    const largo = RADIO - RADIO_NUCLEO - (r.placa ? r.placa * 2 : 0);
    for (let k = 0; k < 6; k++) {
      g.save();
      g.rotate((k / 6) * Math.PI * 2);
      g.translate(0, -RADIO_NUCLEO);
      rama(g, largo, r.niveles, r, tramos);
      if (r.placa) {
        const p = g.getTransform().transformPoint(new DOMPoint(0, -largo - r.placa));
        hexagono(placas, p.x - LADO / 2, p.y - LADO / 2, r.placa);
      }
      g.restore();
    }
    // Los caminos se guardaron en coordenadas de la imagen: se pintan sin transformar
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    tramos.forEach((camino, nivel) => {
      g.lineWidth = 0.9 + nivel * 0.6;
      g.stroke(camino);
    });
    g.restore();
    if (r.placa) {
      g.lineWidth = 1.4;
      g.stroke(placas);
    }
  } else {
    // El núcleo: un copo de Koch y, dentro, un hexágono y un punto
    const camino = new Path2D();
    const vertices = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2 + (variante % 2) * (Math.PI / 3);
      return [Math.cos(a) * RADIO_NUCLEO, Math.sin(a) * RADIO_NUCLEO] as const;
    });
    camino.moveTo(vertices[0][0], vertices[0][1]);
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = vertices[i];
      const [bx, by] = vertices[(i + 1) % 3];
      koch(camino, ax, ay, bx, by, 2 + (variante % 2));
    }
    g.lineWidth = 1.5;
    g.stroke(camino);
    const centro = new Path2D();
    hexagono(centro, 0, 0, RADIO_NUCLEO * 0.42);
    g.lineWidth = 1.2;
    g.stroke(centro);
    g.beginPath();
    g.arc(0, 0, 2.6, 0, Math.PI * 2);
    g.fill();
  }
  cristales.set(clave, c);
  return c;
}
