import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ajustesDe,
  azar,
  cuantas,
  destellosPorSegundo,
  MAX_PARTICULAS,
  parpadeoSeguro,
  type AjustesEfecto,
} from './efectos';
import { cristal, VARIANTES_CRISTAL } from './cristales';
import { imagenEfecto } from './imagenesEfecto';
import { sello, VARIANTES_SELLO } from './sellos';
import type { EfectoSkin } from './tipos';

interface Particula {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tam: number;
  op: number;
  color: string;
  /** Si es un color claro: brilla (con halo y mezcla aditiva); los oscuros, no. */
  claro: boolean;
  edad: number;
  vida: number;
  angulo: number;
  giro: number;
  fase: number;
  /** Remolino: radio y velocidad angular (rad/s). */
  radio: number;
  vuelta: number;
  /** El sello o el copo fractal que dibuja (su variante), o los puntos del arco de un chispazo. */
  runa: number;
  puntos: [number, number][];
}

interface Capa {
  ajustes: AjustesEfecto;
  intensidad: number;
  particulas: Particula[];
  /** Chispazos pendientes (se acumulan con el tiempo; nace uno al llegar a 1). */
  pendientes: number;
  /** Relámpago: cuándo toca el siguiente y cuánto queda del actual. */
  relampago: { siguiente: number; alfa: number };
}

/** Si un color (#rrggbb) es claro: con luz. */
function esClaro(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 60;
}

/** Imágenes pequeñas ya dibujadas (halo y humo de cada color), para no recalcular degradados en cada fotograma. */
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(tipo: 'halo' | 'humo', color: string): HTMLCanvasElement {
  const clave = `${tipo}:${color}`;
  const hecho = sprites.get(clave);
  if (hecho) return hecho;
  const lado = tipo === 'halo' ? 64 : 128;
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
  if (tipo === 'halo') {
    d.addColorStop(0, color);
    d.addColorStop(0.18, color);
    d.addColorStop(0.35, `${color}66`);
    d.addColorStop(1, `${color}00`);
  } else {
    d.addColorStop(0, `${color}ff`);
    d.addColorStop(0.5, `${color}80`);
    d.addColorStop(1, `${color}00`);
  }
  g.fillStyle = d;
  g.fillRect(0, 0, lado, lado);
  sprites.set(clave, c);
  return c;
}

/** Un chispazo: una línea quebrada de un extremo a otro. */
function arco(largo: number): [number, number][] {
  const angulo = Math.random() * Math.PI * 2;
  const pasos = 6 + Math.floor(Math.random() * 4);
  const puntos: [number, number][] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const desvio = i === 0 || i === pasos ? 0 : (Math.random() - 0.5) * largo * 0.35;
    puntos.push([Math.cos(angulo) * largo * t - Math.sin(angulo) * desvio, Math.sin(angulo) * largo * t + Math.cos(angulo) * desvio]);
  }
  return puntos;
}

/** Dónde nace una partícula: `inicio` es el primer reparto (por toda su zona, ya en marcha). */
function nacer(a: AjustesEfecto, ancho: number, alto: number, inicio: boolean): Particula {
  const tam = azar(a.tamano);
  const color = a.colores[Math.floor(Math.random() * a.colores.length)];
  const margen = tam * 2;
  let x = Math.random() * ancho;
  let y = Math.random() * alto;
  if (a.zona === 'arriba') {
    x = -ancho * 0.2 + Math.random() * ancho * 1.4;
    y = inicio ? Math.random() * alto : -margen;
  } else if (a.zona === 'abajo') {
    y = inicio || a.vida ? alto * 0.45 + Math.random() * alto * 0.6 : alto + margen;
  } else if (a.zona === 'suelo') {
    y = alto * 0.78 + Math.random() * alto * 0.3;
  }
  const vida = a.vida ? azar(a.vida) : Infinity;
  return {
    x,
    y,
    vx: azar(a.vx),
    vy: azar(a.vy),
    tam,
    op: azar(a.opacidad),
    color,
    claro: esClaro(color),
    // Al empezar, cada una por un momento distinto de su vida: así no nacen todas a la vez
    edad: inicio && a.vida ? Math.random() * vida : 0,
    vida,
    angulo: Math.random() * Math.PI * 2,
    giro: a.giro ? (Math.random() * 2 - 1) * a.giro : 0,
    fase: Math.random() * Math.PI * 2,
    radio: a.remolino ? a.remolino * (0.4 + Math.random() * 0.6) : 0,
    vuelta: a.vueltas ? azar(a.vueltas) * Math.PI * 2 * (Math.random() < 0.5 ? -1 : 1) : 0,
    runa: Math.floor(Math.random() * (a.forma === 'cristal' ? VARIANTES_CRISTAL : VARIANTES_SELLO)),
    puntos: a.forma === 'chispa' ? arco(tam) : [],
  };
}

/** Mueve una partícula `dt` segundos (y la hace renacer si se acaba o sale). */
function mover(p: Particula, a: AjustesEfecto, dt: number, t: number, ancho: number, alto: number): Particula {
  p.edad += dt;
  if (p.edad >= p.vida) return nacer(a, ancho, alto, false);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (a.deriva) p.x += Math.sin(t * 0.9 + p.fase) * a.deriva * dt;
  if (p.radio) {
    // Remolino: sobre su camino, un círculo (la derivada de r·(cos, sin))
    const th = p.fase + t * p.vuelta;
    p.x += -Math.sin(th) * p.radio * p.vuelta * dt;
    p.y += Math.cos(th) * p.radio * p.vuelta * dt;
  }
  p.angulo += p.giro * dt;
  const m = p.tam * 3 + 20;
  if (p.vida === Infinity) {
    // Sin vida: cruza la pantalla y vuelve a entrar por el otro lado
    if (p.y > alto + m) return nacer(a, ancho, alto, false);
    if (p.y < -m) p.y = alto + m;
    if (p.x < -m) p.x = ancho + m;
    else if (p.x > ancho + m) p.x = -m;
  }
  return p;
}

/** La transparencia de una partícula ahora: la suya, al nacer y al apagarse, y su parpadeo. */
function alfa(p: Particula, a: AjustesEfecto, t: number): number {
  let f = p.op;
  if (p.vida !== Infinity) {
    const r = p.edad / p.vida;
    f *= r < 0.2 ? r / 0.2 : r > 0.7 ? (1 - r) / 0.3 : 1;
  }
  const hz = parpadeoSeguro(a);
  if (hz) f *= 0.6 + 0.4 * Math.sin(t * hz * Math.PI * 2 + p.fase);
  return Math.max(0, Math.min(1, f));
}

function dibujar(g: CanvasRenderingContext2D, p: Particula, a: AjustesEfecto, al: number, t: number) {
  if (al <= 0.01) return;
  const luz = !!a.brillo && p.claro;
  g.globalAlpha = al;
  g.globalCompositeOperation = luz ? 'lighter' : 'source-over';
  switch (a.forma) {
    case 'punto':
    case 'copo': {
      if (luz) {
        const s = p.tam * 7;
        g.drawImage(sprite('halo', p.color), p.x - s / 2, p.y - s / 2, s, s);
      } else {
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.tam, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'gota':
    case 'brizna': {
      const v = Math.hypot(p.vx, p.vy) || 1;
      g.strokeStyle = p.color;
      g.lineWidth = a.forma === 'gota' ? 1 : 1.5;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - (p.vx / v) * p.tam, p.y - (p.vy / v) * p.tam);
      g.stroke();
      break;
    }
    case 'hoja': {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angulo);
      // Da vueltas en el aire: se estrecha y se ensancha
      g.scale(Math.cos(t * 1.7 + p.fase), 1);
      g.fillStyle = p.color;
      g.beginPath();
      g.ellipse(0, 0, p.tam, p.tam * 0.45, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      break;
    }
    case 'humo': {
      const s = p.tam * (1 + (p.vida === Infinity ? 0 : (p.edad / p.vida) * 0.4));
      g.drawImage(sprite('humo', p.color), p.x - s / 2, p.y - s / 2, s, s);
      break;
    }
    case 'chispa': {
      g.save();
      g.translate(p.x, p.y);
      g.strokeStyle = p.color;
      g.lineJoin = 'round';
      for (const [ancho, f] of [
        [5, 0.25],
        [1.4, 1],
      ]) {
        g.globalAlpha = al * f;
        g.lineWidth = ancho;
        g.beginPath();
        p.puntos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
      g.restore();
      break;
    }
    case 'runa': {
      // El sello: el aro gira hacia un lado y el interior hacia el otro; al nacer crece un poco
      const r = p.vida === Infinity ? 1 : Math.min(1, p.edad / (p.vida * 0.25));
      const s = p.tam * 2 * (128 / 118) * (0.85 + 0.15 * r);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angulo);
      g.drawImage(sello(p.color, p.runa, 'fuera'), -s / 2, -s / 2, s, s);
      g.rotate(-p.angulo * 2.6);
      g.drawImage(sello(p.color, p.runa, 'dentro'), -s / 2, -s / 2, s, s);
      g.restore();
      break;
    }
    case 'cristal': {
      // El copo fractal, como el sello: los brazos giran hacia un lado y el núcleo hacia el otro; al nacer crece un poco
      const r = p.vida === Infinity ? 1 : Math.min(1, p.edad / (p.vida * 0.25));
      const s = p.tam * 2 * (128 / 118) * (0.85 + 0.15 * r);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angulo);
      g.drawImage(cristal(p.color, p.runa, 'fuera'), -s / 2, -s / 2, s, s);
      g.rotate(-p.angulo * 2.6);
      g.drawImage(cristal(p.color, p.runa, 'dentro'), -s / 2, -s / 2, s, s);
      g.restore();
      break;
    }
    case 'imagen': {
      // Un efecto propio: sus capas, una encima de otra y centradas, cada una con su giro (al nacer crece un poco si se apaga sola)
      const r = p.vida === Infinity ? 1 : Math.min(1, p.edad / (p.vida * 0.25));
      const s = p.tam * 2 * (0.85 + 0.15 * r);
      for (const capa of a.capas ?? []) {
        const img = imagenEfecto(capa.imagen);
        if (!img) continue;
        // Dentro de un cuadrado de lado s, sin deformarla
        const k = s / Math.max(img.naturalWidth, img.naturalHeight);
        const w = img.naturalWidth * k;
        const h = img.naturalHeight * k;
        g.save();
        g.translate(p.x, p.y);
        if (capa.giro) g.rotate(p.angulo + capa.giro * p.edad);
        g.drawImage(img, -w / 2, -h / 2, w, h);
        g.restore();
      }
      break;
    }
    case 'murcielago': {
      const aleteo = Math.sin(t * 11 + p.fase);
      const s = p.tam;
      g.save();
      g.translate(p.x, p.y);
      g.scale(p.vx < 0 ? -1 : 1, 1);
      g.fillStyle = p.color;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-s * 0.5, -s * 0.8 * aleteo, -s, -s * 0.2 * aleteo);
      g.quadraticCurveTo(-s * 0.55, s * 0.05, 0, s * 0.18);
      g.quadraticCurveTo(s * 0.55, s * 0.05, s, -s * 0.2 * aleteo);
      g.quadraticCurveTo(s * 0.5, -s * 0.8 * aleteo, 0, 0);
      g.fill();
      g.restore();
      break;
    }
  }
}

/** Las capas de una skin para una pantalla así, con el tope de partículas repartido. */
function crearCapas(efectos: EfectoSkin[], ancho: number, alto: number): Capa[] {
  const capas = efectos
    .map((e) => ({ ajustes: ajustesDe(e), intensidad: e.intensidad }))
    .filter((c): c is { ajustes: AjustesEfecto; intensidad: number } => c.ajustes !== null);
  const total = capas.reduce((n, c) => n + cuantas(c.ajustes, c.intensidad, ancho, alto), 0);
  const factor = total > MAX_PARTICULAS ? MAX_PARTICULAS / total : 1;
  return capas.map(({ ajustes, intensidad }) => ({
    ajustes,
    intensidad,
    particulas: Array.from({ length: Math.round(cuantas(ajustes, intensidad, ancho, alto) * factor) }, () =>
      nacer(ajustes, ancho, alto, true),
    ),
    pendientes: 0,
    relampago: { siguiente: ajustes.relampagos ? azar(ajustes.relampagos) : Infinity, alfa: 0 },
  }));
}

/**
 * Los efectos de la skin (nieve, lluvia, polvo de Doom, runas…) en un canvas fijo por
 * detrás de la plaza, encima del fondo y del cielo. Solo los que tocan ahora (siempre,
 * de día o de noche), o con `contenida` dentro de su caja (la vista previa del gestor). Se para con la pestaña oculta (requestAnimationFrame no corre) y
 * no lo monta SalaJuego si se pide menos movimiento o sin efectos animados. Decorativo:
 * fuera del árbol de accesibilidad.
 */
const CapaEfectos = ({ efectos, noche, contenida = false }: { efectos: EfectoSkin[]; noche: boolean; contenida?: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visibles = efectos.filter((e) => e.cuando === 'siempre' || (e.cuando === 'noche') === noche);
  const clave = JSON.stringify(visibles);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const lista = JSON.parse(clave) as EfectoSkin[];
    let ancho = 0;
    let alto = 0;
    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      ancho = contenida ? canvas.clientWidth : window.innerWidth;
      alto = contenida ? canvas.clientHeight : window.innerHeight;
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    medir();
    const capas = crearCapas(lista, ancho, alto);
    window.addEventListener('resize', medir);

    let antes = performance.now();
    let pedido = 0;
    const paso = (ahora: number) => {
      // Tras volver a la pestaña, sin saltos
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      const t = ahora / 1000;
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, ancho, alto);
      let velo = 0;
      for (const c of capas) {
        const a = c.ajustes;
        // Chispazos: nacen a su ritmo (con el tope por fotosensibilidad) y se van
        const ritmo = destellosPorSegundo(a, c.intensidad);
        if (ritmo > 0) {
          // Nunca más rápido que su ritmo; con algo de azar, solo más despacio
          c.pendientes += dt * ritmo;
          if (c.pendientes >= 1) {
            c.pendientes = -Math.random() * 0.6;
            c.particulas.push(nacer(a, ancho, alto, false));
          }
          c.particulas = c.particulas.filter((p) => p.edad + dt < p.vida);
        }
        for (let i = 0; i < c.particulas.length; i++) {
          const p = ritmo > 0 ? c.particulas[i] : (c.particulas[i] = mover(c.particulas[i], a, dt, t, ancho, alto));
          if (ritmo > 0) p.edad += dt;
          dibujar(g, p, a, alfa(p, a, t), t);
        }
        // Relámpago: un velo claro que sube y baja despacio, uno cada tantos segundos
        const r = c.relampago;
        if (a.relampagos) {
          r.siguiente -= dt;
          if (r.siguiente <= 0) {
            r.alfa = 0.1 * Math.max(0.3, c.intensidad);
            r.siguiente = azar(a.relampagos);
          }
          r.alfa = Math.max(0, r.alfa - dt * 0.18);
          velo = Math.max(velo, r.alfa);
        }
      }
      if (velo > 0) {
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = velo;
        g.fillStyle = '#dfe8ff';
        g.fillRect(0, 0, ancho, alto);
      }
      pedido = requestAnimationFrame(paso);
    };
    pedido = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(pedido);
      window.removeEventListener('resize', medir);
    };
  }, [clave, contenida]);

  if (visibles.length === 0) return null;
  // En una vista previa: dentro de su caja
  if (contenida) return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
  // En el body, como el cielo: detrás de la sala y delante del fondo
  return createPortal(
    <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-1 h-full w-full" />,
    document.body,
  );
};

export default CapaEfectos;
