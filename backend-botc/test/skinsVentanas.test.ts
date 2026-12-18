import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { formatoDeArchivo } from '@lasecta/backend-comun/models/archivos';
import { archivosDe, mapearArchivos, prepararDefinicion } from '../src/models/skins/skins';
import { SkinCarpetaRepository } from '../src/repositories/disco/skins/SkinCarpetaRepository';

/** Unas ventanas como las del cómic de Doom, con sus archivos. */
const VENTANAS = {
  fuentes: { titulos: 'fuentes/bangers.woff2', texto: 'Cinzel' },
  marco: { fondo: '#15241a', trama: '#b8e6b4', borde: '#050a06', grosor: 4, radio: 6, sombra: '#050a06', filo: '#5fae6e' },
  reparto: {
    forma: 'tarjeta',
    titulo: { tamano: 40, color: '#e6f7e2', sombra: '#2f6b3c', giro: -1.5, mayusculas: true },
    vivos: { fondo: '#e9e09a', texto: '#101810', giro: 1 },
    numero: { tamano: 84, color: '#f4f1e4' },
    tipos: { aldeanos: { color: '#2f6fb3', hondo: '#10294a', tinta: '#9cc8f2', icono: 'iconos/estrella.svg' } },
  },
  panel: { barra: { fondo: '#0e1a12', activa: '#5fae6e', textoActiva: '#0b130d', texto: '#b8e6b4' }, iconos: { mensajes: 'iconos/mensajes.svg' } },
  chat: {
    burbuja: { fondo: '#f4f1e4', texto: '#101810', borde: '#050a06', radio: 14, tamano: 15 },
    vacio: { icono: 'iconos/vacio.svg', estallido: '#e9e09a', tamano: 30 },
    entrada: { fondo: '#0b130d', borde: '#2f6b3c', enviar: '#5fae6e', iconoEnviar: 'iconos/enviar.png' },
  },
  cartela: {
    fondo: '#fff3c4',
    trama: '#f2b632',
    borde: '#111111',
    grosor: 3,
    sombra: '#111111',
    giro: -1,
    titulo: { tamano: 30, color: '#ffd23f', sombra: '#d6202a', mayusculas: true },
    version: { fondo: '#1d5fb0', texto: '#ffffff', giro: -3 },
    autor: { color: '#111111', giro: -2 },
  },
};

const error = (ventanas: unknown) => {
  const r = prepararDefinicion({ ventanas });
  return 'error' in r ? r.error : null;
};

describe('las ventanas de una skin', () => {
  it('valen como las del cómic, y sus archivos son de la skin (las fuentes de la sala, no)', () => {
    const r = prepararDefinicion({ ventanas: VENTANAS });
    if ('error' in r) throw new Error(r.error);
    expect(r.definicion.ventanas?.reparto?.forma).toBe('tarjeta');
    expect(r.definicion.ventanas?.marco?.grosor).toBe(4);
    expect(r.definicion.ventanas?.cartela?.version?.fondo).toBe('#1d5fb0');
    expect(archivosDe(r.definicion).sort()).toEqual(
      ['fuentes/bangers.woff2', 'iconos/enviar.png', 'iconos/estrella.svg', 'iconos/mensajes.svg', 'iconos/vacio.svg'].sort(),
    );
  });

  it('los archivos subidos toman el nombre de su pieza', () => {
    const r = prepararDefinicion({ ventanas: VENTANAS });
    if ('error' in r) throw new Error(r.error);
    const nombres: string[] = [];
    mapearArchivos(r.definicion, (v, p) => (nombres.push(p.nombre), v));
    expect(nombres).toContain('ventanas/iconos/aldeanos');
    expect(nombres).toContain('ventanas/iconos/mensajes');
    expect(nombres).toContain('ventanas/iconos/enviar');
    expect(nombres).toContain('ventanas/fuentes/titulos');
    expect(nombres).not.toContain('ventanas/fuentes/texto');
  });

  it('no valen colores, giros, tamaños, formas ni claves que no son', () => {
    expect(error({ marco: { fondo: 'verde' } })).toMatch(/el marco, el fondo: tiene que ser un color/);
    expect(error({ reparto: { titulo: { giro: 20 } } })).toMatch(/entre -5 y 5/);
    expect(error({ chat: { burbuja: { tamano: 8 } } })).toMatch(/entre 12 y 24/);
    expect(error({ reparto: { forma: 'circulo' } })).toMatch(/arco, tarjeta/);
    expect(error({ reparto: { tipos: { viajeros: {} } } })).toMatch(/no tiene «viajeros»/);
    expect(error({ panel: { iconos: { mensajes: 'iconos/mensajes.mp3' } } })).toMatch(/svg, webp, png/);
    expect(error({ otra: {} })).toMatch(/no tiene «otra»/);
    expect(error({ cartela: { titulo: { tamano: 60 } } })).toMatch(/cartela del guion, el título, el tamaño.*entre 14 y 40/);
    expect(error({ cartela: { autor: { giro: 9 } } })).toMatch(/entre -5 y 5/);
  });

  it('el texto tiene que leerse sobre su fondo', () => {
    expect(error({ chat: { burbuja: { fondo: '#f4f1e4', texto: '#dddddd' } } })).toMatch(/burbujas no se lee bien/);
    expect(error({ reparto: { vivos: { fondo: '#e9e09a', texto: '#ffffff' } } })).toMatch(/vivos no se lee bien/);
    expect(error({ marco: { fondo: '#15241a' }, reparto: { tipos: { demonios: { tinta: '#3f0f0c' } } } })).toMatch(/demonios no se lee bien/);
    expect(error({ cartela: { version: { fondo: '#1d5fb0', texto: '#2a4f80' } } })).toMatch(/versión del guion no se lee bien/);
    expect(error({ cartela: { fondo: '#fff3c4', autor: { color: '#f2e6b0' } } })).toMatch(/autor del guion no se lee bien/);
    // El título, sobre su contorno (el borde): amarillo sobre negro, aunque el fondo sea claro
    expect(error({ cartela: { fondo: '#fff3c4', borde: '#111111', titulo: { color: '#ffd23f' } } })).toBeNull();
    expect(error({ cartela: { fondo: '#fff3c4', titulo: { color: '#ffd23f' } } })).toMatch(/título del guion no se lee bien/);
  });
});

describe('los iconos SVG', () => {
  const svg = (texto: string) => formatoDeArchivo(Buffer.from(texto, 'utf8'));

  it('se reconocen los dibujos sin más', () => {
    expect(svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24z" fill="currentColor"/></svg>')).toBe('svg');
    expect(svg('<?xml version="1.0"?>\n<!-- un icono -->\n<svg viewBox="0 0 1 1"><use href="#a"/></svg>')).toBe('svg');
  });

  it('no valen con código, HTML dentro, entidades ni enlaces a otros archivos', () => {
    expect(svg('<svg><script>alert(1)</script></svg>')).toBeNull();
    expect(svg('<svg onload="alert(1)"></svg>')).toBeNull();
    expect(svg('<svg><foreignObject><p>hola</p></foreignObject></svg>')).toBeNull();
    expect(svg('<svg><a href="javascript:alert(1)"/></svg>')).toBeNull();
    expect(svg('<svg><image href="https://otro.sitio/x.png"/></svg>')).toBeNull();
    expect(svg('<!DOCTYPE svg [<!ENTITY x "y">]><svg></svg>')).toBeNull();
    expect(svg('<html><svg></svg></html>')).toBeNull();
  });
});

describe('las ventanas en el skin.yml', () => {
  let carpeta = '';
  afterEach(() => fs.rmSync(carpeta, { recursive: true, force: true }));

  it('se guardan y se leen igual', async () => {
    carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'skins-ventanas-'));
    const repo = new SkinCarpetaRepository(path.join(carpeta, 'repo'), carpeta);
    await repo.guardar('comic', { nombre: 'Cómic', ventanas: VENTANAS } as never);
    const leida = (await repo.leer('comic'))!;
    expect(leida.datos.ventanas).toEqual(VENTANAS);
  });
});
