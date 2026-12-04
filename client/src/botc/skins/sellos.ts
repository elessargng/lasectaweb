/**
 * Los sellos arcanos del efecto «runas» (ver CapaEfectos): un anillo doble con una
 * banda de runas alrededor y, dentro, una estrella de varias puntas con un círculo y
 * una runa en el centro. Cada sello se dibuja una sola vez (por color y variante) en
 * dos imágenes, el aro y el interior, que CapaEfectos hace girar en sentidos
 * contrarios. Las runas son trazos (un palo y unas ramas), no letras: no dependen de
 * ninguna fuente.
 */

/** Cuántos sellos distintos hay (cambian la estrella y las runas). */
export const VARIANTES_SELLO = 4;

/** El lado en px de cada imagen (se dibuja a este tamaño y se escala al pintarla). */
const LADO = 256;

/** Un azar repetible: el mismo sello sale siempre igual. */
function azarFijo(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Una runa: un palo vertical de alto `alto` y de una a tres ramas en diagonal, como
 * las de verdad. Centrada en (0, 0), hacia arriba.
 */
function runa(g: CanvasRenderingContext2D, alto: number, azar: () => number) {
  const m = alto / 2;
  g.moveTo(0, -m);
  g.lineTo(0, m);
  const ramas = 1 + Math.floor(azar() * 3);
  for (let i = 0; i < ramas; i++) {
    const y = -m + azar() * alto * 0.7;
    const lado = azar() < 0.5 ? -1 : 1;
    const largo = alto * (0.25 + azar() * 0.2);
    // Hacia arriba o hacia abajo, y a veces en forma de punta (dos ramas que se juntan)
    const baja = azar() < 0.5 ? 1 : -1;
    g.moveTo(0, y);
    g.lineTo(lado * largo, y + baja * largo * 0.8);
    if (azar() < 0.3) g.lineTo(0, y + baja * largo * 1.6);
  }
}

const sellos = new Map<string, HTMLCanvasElement>();

/** El aro (`fuera`) o el interior (`dentro`) de un sello, de ese color y variante. */
export function sello(color: string, variante: number, parte: 'fuera' | 'dentro'): HTMLCanvasElement {
  const clave = `${color}:${variante}:${parte}`;
  const hecho = sellos.get(clave);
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
  g.shadowBlur = 6;
  const azar = azarFijo(variante * 7919 + (parte === 'fuera' ? 1 : 2));

  if (parte === 'fuera') {
    // El anillo doble
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(0, 0, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 0, 96, 0, Math.PI * 2);
    g.stroke();
    // La banda de runas entre los dos, de pie hacia fuera
    const cuantas = 18;
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < cuantas; i++) {
      g.save();
      g.rotate((i / cuantas) * Math.PI * 2);
      g.translate(0, -107);
      runa(g, 13, azar);
      g.restore();
    }
    g.stroke();
    // Unas marcas finas por dentro del anillo pequeño
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const largo = i % 4 === 0 ? 7 : 3;
      g.moveTo(Math.cos(a) * 92, Math.sin(a) * 92);
      g.lineTo(Math.cos(a) * (92 - largo), Math.sin(a) * (92 - largo));
    }
    g.stroke();
  } else {
    // La estrella: n puntas, uniendo cada punta con la de dos más allá
    const puntas = 5 + variante;
    const salto = puntas === 6 ? 2 : Math.floor((puntas - 1) / 2);
    const radio = 80;
    const punto = (i: number) => {
      const a = (i / puntas) * Math.PI * 2 - Math.PI / 2;
      return [Math.cos(a) * radio, Math.sin(a) * radio] as const;
    };
    g.lineWidth = 1.6;
    g.beginPath();
    if (puntas === 6) {
      // El hexagrama: dos triángulos
      for (const inicio of [0, 1]) {
        for (let k = 0; k <= 3; k++) {
          const [x, y] = punto(inicio + k * 2);
          if (k === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
      }
    } else {
      for (let k = 0; k <= puntas; k++) {
        const [x, y] = punto(k * salto);
        if (k === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
    }
    g.stroke();
    // Un punto en cada punta
    for (let i = 0; i < puntas; i++) {
      const [x, y] = punto(i);
      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
    }
    // El círculo del centro, limpio (sin las líneas de la estrella), y la runa grande
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.shadowBlur = 0;
    g.beginPath();
    g.arc(0, 0, 38, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(0, 0, 34, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.4;
    g.beginPath();
    runa(g, 40, azar);
    g.stroke();
  }
  sellos.set(clave, c);
  return c;
}
