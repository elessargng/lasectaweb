import { describe, expect, it } from 'vitest';
import { MemoriaImagenRepository } from '@lasecta/backend-comun/repositories/disco/ImagenRepository';
import { comprobarArchivo, formatoDeArchivo } from '@lasecta/backend-comun/models/archivos';
import type { ISkinRepository } from '../src/interfaces/repositories/skins/ISkinRepository';
import type { SkinDto } from '../src/dto/skins/SkinDto';
import { contraste, enTemporada, prepararDefinicion, recursosSobrantes, REGLA_RECURSO_SKIN, skinDeTemporada } from '../src/models/skins/skins';
import { SkinError, SkinService } from '../src/services/skins/SkinService';

/** Un archivo subido para las skins (ruta válida). */
const subido = (n: number, ext: string) => `/uploads/skins/00000000-0000-0000-0000-${String(n).padStart(12, '0')}.${ext}`;

/** Unas cabeceras de cada formato, con relleno. */
const archivo = (cabecera: number[] | string, largo = 64) => {
  const inicio = typeof cabecera === 'string' ? Buffer.from(cabecera, 'latin1') : Buffer.from(cabecera);
  return Buffer.concat([inicio, Buffer.alloc(Math.max(0, largo - inicio.length))]);
};

/** Un repositorio de skins en memoria. */
function repositorioFalso(): ISkinRepository {
  const skins = new Map<number, SkinDto>();
  let siguiente = 1;
  let reloj = 0;
  const marca = () => `2026-01-01T00:00:${String(reloj++).padStart(2, '0')}Z`;
  return {
    listar: async () => [...skins.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)),
    buscar: async (id) => skins.get(id) ?? null,
    existeNombre: async (nombre, salvoId) =>
      [...skins.values()].some((s) => s.nombre.toLowerCase() === nombre.toLowerCase() && s.id !== salvoId),
    crear: async (nombre, definicion) => {
      const id = siguiente++;
      skins.set(id, { id, nombre, publicada: false, actualizadaEn: marca(), definicion: JSON.parse(definicion) });
      return id;
    },
    actualizar: async (id, c) => {
      const s = skins.get(id);
      if (!s) return false;
      skins.set(id, {
        ...s,
        nombre: c.nombre ?? s.nombre,
        definicion: c.definicion ? JSON.parse(c.definicion) : s.definicion,
        publicada: c.publicada ?? s.publicada,
        actualizadaEn: marca(),
      });
      return true;
    },
    borrar: async (id) => skins.delete(id),
  };
}

describe('archivos por su contenido', () => {
  it('reconoce vídeos, sonidos y fuentes además de las imágenes', () => {
    expect(formatoDeArchivo(archivo([0, 0, 0, 0x18, ...Buffer.from('ftypmp42')]))).toBe('mp4');
    expect(formatoDeArchivo(archivo([0x1a, 0x45, 0xdf, 0xa3]))).toBe('webm');
    expect(formatoDeArchivo(archivo('ID3'))).toBe('mp3');
    expect(formatoDeArchivo(archivo([0xff, 0xfb, 0x90]))).toBe('mp3');
    expect(formatoDeArchivo(archivo('OggS'))).toBe('ogg');
    expect(formatoDeArchivo(archivo('wOF2'))).toBe('woff2');
    expect(formatoDeArchivo(archivo([0, 1, 0, 0]))).toBe('ttf');
    expect(formatoDeArchivo(archivo('OTTO'))).toBe('otf');
    expect(formatoDeArchivo(archivo([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(formatoDeArchivo(archivo('<html>'))).toBeNull();
  });

  it('cada formato con su tamaño máximo', () => {
    expect(comprobarArchivo(archivo('wOF2'), REGLA_RECURSO_SKIN)).toEqual({ formato: 'woff2' });
    expect(comprobarArchivo(archivo('wOF2', 3 * 1024 * 1024), REGLA_RECURSO_SKIN)).toEqual({ error: REGLA_RECURSO_SKIN.demasiadoGrande });
    expect(comprobarArchivo(archivo('MZ'), REGLA_RECURSO_SKIN)).toEqual({ error: REGLA_RECURSO_SKIN.noValido });
  });
});

describe('la definición de una skin', () => {
  it('se queda con lo que vale y quita lo vacío', () => {
    const r = prepararDefinicion({
      descripcion: '  Magia de Doom  ',
      paleta: { acento: '#2EE86B', peligro: '' },
      efectos: [{ efecto: 'polvoDoom', intensidad: 0.7, colores: ['#000000', '#2ee86b'], cuando: 'siempre' }],
      resplandor: { color: '#1f8a3f', intensidad: 0.3, latido: true },
      fondo: { tipo: 'video', url: subido(1, 'mp4'), poster: subido(2, 'webp'), velo: 0.4 },
      camara: { marco: subido(3, 'png'), corte: 30, aro: '#2ee86b' },
      plaza: { ciudad: { 'cielo-noche': subido(4, 'webp') } },
      sonidos: { ambiente: subido(5, 'ogg'), volumen: 0.5 },
      ficha: {},
    });
    expect('error' in r).toBe(false);
    if ('error' in r) return;
    expect(r.definicion).toEqual({
      descripcion: 'Magia de Doom',
      paleta: { acento: '#2ee86b' },
      efectos: [{ efecto: 'polvoDoom', intensidad: 0.7, colores: ['#000000', '#2ee86b'], cuando: 'siempre' }],
      resplandor: { color: '#1f8a3f', intensidad: 0.3, latido: true },
      fondo: { tipo: 'video', url: subido(1, 'mp4'), poster: subido(2, 'webp'), velo: 0.4 },
      camara: { marco: subido(3, 'png'), corte: 30, aro: '#2ee86b' },
      plaza: { ciudad: { 'cielo-noche': subido(4, 'webp') } },
      sonidos: { ambiente: subido(5, 'ogg'), volumen: 0.5 },
    });
  });

  it('dice por qué no vale', () => {
    const error = (d: unknown) => {
      const r = prepararDefinicion(d);
      return 'error' in r ? r.error : null;
    };
    expect(error({ sombrero: 1 })).toContain('«sombrero»');
    expect(error({ paleta: { acento: 'verde' } })).toContain('#1a2b3c');
    expect(error({ paleta: { violeta: '#ffffff' } })).toContain('«violeta»');
    expect(error({ efectos: [{ efecto: 'confeti', intensidad: 1, cuando: 'siempre' }] })).toContain('no existe');
    expect(error({ efectos: [{ efecto: 'coposFractales', intensidad: 0.6, cuando: 'noche' }] })).toBeNull();
    expect(error({ efectos: [{ efecto: 'nieve', intensidad: 2, cuando: 'siempre' }] })).toContain('entre 0 y 1');
    // Un fondo de vídeo tiene que ser un vídeo, y de los subidos para las skins
    expect(error({ fondo: { tipo: 'video', url: subido(1, 'webp') } })).toContain('mp4');
    expect(error({ fondo: { tipo: 'imagen', url: 'https://otro.sitio/fondo.webp' } })).toContain('archivo subido');
    expect(error({ plaza: { ciudad: { castillo: subido(1, 'webp') } } })).toContain('«castillo»');
    // Las luces de noche, las nubes y las aves también se cambian
    expect('error' in prepararDefinicion({ plaza: { ciudad: { cuervo: subido(3, 'webp'), golondrina: subido(4, 'png') } } })).toBe(false);
    expect('error' in prepararDefinicion({ plaza: { ciudad: { 'luces-farol': subido(1, 'webp'), 'nube-2': subido(2, 'png') } } })).toBe(false);
    expect(error({ plaza: { silla: 'sofa' } })).toContain('tronos');
    expect(error({ plaza: { sillas: { derecha: subido(1, 'webp') } } })).toContain('«derecha»');
    expect(error({ plaza: { sillas: { arriba: subido(1, 'mp3') } } })).toContain('webp');
    expect('error' in prepararDefinicion({ plaza: { silla: 'tronos', halo: '#2ee86b' } })).toBe(false);
    expect(error({ temporada: { desde: '13-01', hasta: '12-01' } })).toContain('mes-día');
  });

  it('el texto tiene que leerse (contraste AA)', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21);
    const r = prepararDefinicion({ paleta: { texto: '#333333', fondo: '#222222' } });
    expect('error' in r && r.error).toContain('no se lee bien');
    expect('error' in prepararDefinicion({ paleta: { texto: '#f0fff0', fondo: '#000000', superficie: '#050805' } })).toBe(false);
  });

  it('el ambiente de día y el de noche', () => {
    const ok = prepararDefinicion({ sonidos: { ambienteDia: subido(5, 'mp3'), ambienteNoche: subido(6, 'ogg') } });
    expect('definicion' in ok && ok.definicion.sonidos).toEqual({ ambienteDia: subido(5, 'mp3'), ambienteNoche: subido(6, 'ogg') });
    expect('error' in prepararDefinicion({ sonidos: { ambienteNoche: subido(7, 'webp') } })).toBe(true);
    expect(recursosSobrantes({ sonidos: { ambienteDia: 'd', ambienteNoche: 'n' } }, [])).toEqual(['d', 'n']);
  });

  it('el efecto propio: capas de imagen con su giro, movimiento, tamaño y velocidad', () => {
    const propio = {
      capas: [
        { imagen: subido(10, 'png'), giro: 'horario', vueltas: 6 },
        { imagen: subido(11, 'webp'), giro: 'no', vueltas: 30 },
      ],
      movimiento: 'caer',
      tamano: [20, 60],
      velocidad: 40,
      brillo: true,
    };
    const ok = prepararDefinicion({ efectos: [{ efecto: 'propio', intensidad: 0.5, cuando: 'noche', propio, colores: ['#ffffff'] }] });
    expect('definicion' in ok && ok.definicion.efectos).toEqual([
      {
        efecto: 'propio',
        intensidad: 0.5,
        cuando: 'noche',
        propio: { ...propio, capas: [propio.capas[0], { imagen: subido(11, 'webp'), giro: 'no' }] },
      },
    ]);
    const error = (p: unknown) => {
      const r = prepararDefinicion({ efectos: [{ efecto: 'propio', intensidad: 0.5, cuando: 'siempre', propio: p }] });
      return 'error' in r ? r.error : null;
    };
    expect(error(undefined)).toContain('imágenes');
    expect(error({ ...propio, capas: [] })).toContain('al menos una imagen');
    expect(error({ ...propio, capas: Array(5).fill(propio.capas[0]) })).toContain('como mucho 4');
    expect(error({ ...propio, capas: [{ imagen: 'https://otro.sitio/a.png', giro: 'no' }] })).toContain('archivo subido');
    expect(error({ ...propio, capas: [{ imagen: subido(10, 'mp3'), giro: 'no' }] })).toContain('archivo subido');
    expect(error({ ...propio, capas: [{ imagen: subido(10, 'png'), giro: 'loco' }] })).toContain('gira');
    expect(error({ ...propio, capas: [{ imagen: subido(10, 'png'), giro: 'horario', vueltas: 100 }] })).toContain('vueltas');
    expect(error({ ...propio, movimiento: 'saltar' })).toContain('se mueve');
    expect(error({ ...propio, tamano: [80, 20] })).toContain('mínimo');
    expect(error({ ...propio, velocidad: 0 })).toContain('velocidad');
    expect(recursosSobrantes({ efectos: [{ efecto: 'propio', intensidad: 1, cuando: 'siempre', propio }] }, [])).toEqual([subido(10, 'png'), subido(11, 'webp')]);
  });

  it('quitar el cielo estrellado de la noche', () => {
    const ok = prepararDefinicion({ sinCielo: true });
    expect('definicion' in ok && ok.definicion).toEqual({ sinCielo: true });
    const no = prepararDefinicion({ sinCielo: false, descripcion: 'x' });
    expect('definicion' in no && no.definicion).toEqual({ descripcion: 'x' });
    expect('error' in prepararDefinicion({ sinCielo: 'si' })).toBe(true);
  });

  it('una mano propia: una imagen por gesto', () => {
    const ok = prepararDefinicion({ manos: { palma: subido(8, 'png'), senalar: subido(9, 'webp'), puno: '' } });
    expect('definicion' in ok && ok.definicion.manos).toEqual({ palma: subido(8, 'png'), senalar: subido(9, 'webp') });
    expect('error' in prepararDefinicion({ manos: { pulgar: subido(8, 'png') } })).toBe(true);
    expect('error' in prepararDefinicion({ manos: { palma: subido(8, 'mp3') } })).toBe(true);
    expect('error' in prepararDefinicion({ manos: { palma: 'https://otro.sitio/mano.png' } })).toBe(true);
    expect(recursosSobrantes({ manos: { palma: 'p', paz: 'z' } }, [])).toEqual(['p', 'z']);
  });

  it('las velas (colores) y la mano (una de las de la sala)', () => {
    const ok = prepararDefinicion({ vela: { cera: '#123456', llama: '#2EE86B' }, mano: 'guantelete' });
    expect('definicion' in ok && ok.definicion).toEqual({ vela: { cera: '#123456', llama: '#2ee86b' }, mano: 'guantelete' });
    expect('error' in prepararDefinicion({ mano: 'azar' })).toBe(true);
    expect('error' in prepararDefinicion({ vela: { llama: 'verde' } })).toBe(true);
  });

  it('las fuentes: una de la sala por su nombre o una subida, y las de la sala no son archivos suyos', () => {
    const r = prepararDefinicion({ fuentes: { titulos: 'Cinzel', rotulos: 'Comic Sans' } });
    expect('error' in r && r.error).toMatch(/rótulos/);
    const ok = prepararDefinicion({ fuentes: { titulos: 'Cinzel' } });
    expect('definicion' in ok && ok.definicion.fuentes).toEqual({ titulos: 'Cinzel' });
    expect(recursosSobrantes({ fuentes: { titulos: 'Cinzel' } }, [])).toEqual([]);
  });
});

describe('temporadas', () => {
  it('una temporada puede cruzar el año', () => {
    expect(enTemporada('12-30', { desde: '12-20', hasta: '01-06' })).toBe(true);
    expect(enTemporada('01-03', { desde: '12-20', hasta: '01-06' })).toBe(true);
    expect(enTemporada('02-01', { desde: '12-20', hasta: '01-06' })).toBe(false);
    expect(enTemporada('10-31', { desde: '10-25', hasta: '11-02' })).toBe(true);
  });

  it('toca la publicada más concreta', () => {
    const skin = (id: number, desde: string, hasta: string, publicada = true): SkinDto => ({
      id,
      nombre: `s${id}`,
      publicada,
      actualizadaEn: '',
      definicion: { temporada: { desde, hasta } },
    });
    const todas = [skin(1, '12-01', '01-31'), skin(2, '12-20', '12-26'), skin(3, '12-24', '12-25', false)];
    expect(skinDeTemporada(todas, new Date(2026, 11, 24))?.id).toBe(2);
    expect(skinDeTemporada(todas, new Date(2027, 0, 10))?.id).toBe(1);
    expect(skinDeTemporada(todas, new Date(2026, 5, 1))).toBeNull();
  });
});

describe('las skins guardadas', () => {
  it('nacen sin publicar: el catálogo solo enseña las publicadas', async () => {
    const servicio = new SkinService(repositorioFalso(), new MemoriaImagenRepository());
    const doom = await servicio.crear('  Avengers   Doomsday ', { descripcion: 'Magia de Doom' });
    expect(doom.nombre).toBe('Avengers Doomsday');
    expect((await servicio.catalogo()).skins).toEqual([]);
    expect(await servicio.publicada(doom.id)).toBeNull();
    await servicio.cambiar(doom.id, { publicada: true });
    expect((await servicio.catalogo()).skins).toEqual([{ id: doom.id, nombre: 'Avengers Doomsday', descripcion: 'Magia de Doom' }]);
    expect((await servicio.publicada(doom.id))?.id).toBe(doom.id);
  });

  it('no repite nombres ni guarda lo que no vale', async () => {
    const servicio = new SkinService(repositorioFalso(), new MemoriaImagenRepository());
    await servicio.crear('Navidad', {});
    await expect(servicio.crear('navidad', {})).rejects.toThrow('Ya hay una skin');
    await expect(servicio.crear('   ', {})).rejects.toThrow(SkinError);
    await expect(servicio.crear('Otra', { paleta: { acento: 'rojo' } })).rejects.toThrow(SkinError);
    expect(await servicio.cambiar(99, { publicada: true })).toBeNull();
  });

  it('la de temporada sale en el catálogo entera', async () => {
    const servicio = new SkinService(repositorioFalso(), new MemoriaImagenRepository(), () => new Date(2026, 11, 24));
    const navidad = await servicio.crear('Navidad', { temporada: { desde: '12-20', hasta: '01-06' } });
    expect((await servicio.catalogo()).temporada).toBeNull();
    await servicio.cambiar(navidad.id, { publicada: true });
    expect((await servicio.catalogo()).temporada?.nombre).toBe('Navidad');
  });

  it('sube archivos y borra los que dejan de usarse (si no los usa otra)', async () => {
    const archivos = new MemoriaImagenRepository();
    const servicio = new SkinService(repositorioFalso(), archivos);
    const fuente = servicio.subirRecurso(archivo('wOF2'));
    const sonido = servicio.subirRecurso(archivo('OggS'));
    expect(fuente.tipo).toBe('fuente');
    expect(() => servicio.subirRecurso(archivo('MZ'))).toThrow(SkinError);
    expect(() => servicio.subirRecurso(undefined)).toThrow('Falta el archivo');

    const a = await servicio.crear('A', { fuentes: { titulos: fuente.url }, sonidos: { ambiente: sonido.url } });
    await servicio.crear('B', { sonidos: { ambiente: sonido.url } });
    // A deja la fuente: se borra; el sonido lo sigue usando B
    await servicio.cambiar(a.id, { definicion: { sonidos: { ambiente: sonido.url } } });
    expect(archivos.existe('skins', fuente.url)).toBe(false);
    expect(archivos.existe('skins', sonido.url)).toBe(true);
    await servicio.borrar(a.id);
    expect(archivos.existe('skins', sonido.url)).toBe(true);
  });

  it('recursosSobrantes: lo que usaba y ya no usa nadie', () => {
    expect(recursosSobrantes({ sonidos: { gong: 'x', voto: 'y' } }, [{ sonidos: { gong: 'x' } }])).toEqual(['y']);
  });
});
