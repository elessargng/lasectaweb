import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { comprobarArchivo, formatoDeArchivo } from '@lasecta/backend-comun/models/archivos';
import {
  cadenaDe,
  contraste,
  datosDeSkin,
  enTemporada,
  fusionar,
  idDeNombre,
  prepararDefinicion,
  procedencias,
  REGLA_RECURSO_SKIN,
  skinDeTemporada,
  validarSkin,
} from '../src/models/skins/skins';
import { SkinCarpetaRepository } from '../src/repositories/disco/skins/SkinCarpetaRepository';
import { ArchivoSkinCarpetaRepository } from '../src/repositories/disco/skins/ArchivoSkinCarpetaRepository';
import { SkinError, SkinService } from '../src/services/skins/SkinService';

/** Unas cabeceras de cada formato, con relleno. */
const archivo = (cabecera: number[] | string, largo = 64) => {
  const inicio = typeof cabecera === 'string' ? Buffer.from(cabecera, 'latin1') : Buffer.from(cabecera);
  return Buffer.concat([inicio, Buffer.alloc(Math.max(0, largo - inicio.length))]);
};
const PNG = () => archivo([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = () => archivo('RIFF\0\0\0\0WEBPVP8 ');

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
    expect(formatoDeArchivo(PNG())).toBe('png');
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
      fondo: { tipo: 'video', url: 'fondo.mp4', poster: 'fondo-poster.webp', velo: 0.4 },
      camara: { marco: 'camara/marco.png', corte: 30, aro: '#2ee86b' },
      plaza: { ciudad: { 'cielo-noche': 'ciudad/cielo-noche.webp' } },
      sonidos: { ambiente: 'sonidos/ambiente.ogg', volumen: 0.5 },
      ficha: {},
    });
    expect('error' in r).toBe(false);
    if ('error' in r) return;
    expect(r.definicion).toEqual({
      descripcion: 'Magia de Doom',
      paleta: { acento: '#2ee86b' },
      efectos: [{ efecto: 'polvoDoom', intensidad: 0.7, colores: ['#000000', '#2ee86b'], cuando: 'siempre' }],
      resplandor: { color: '#1f8a3f', intensidad: 0.3, latido: true },
      fondo: { tipo: 'video', url: 'fondo.mp4', poster: 'fondo-poster.webp', velo: 0.4 },
      camara: { marco: 'camara/marco.png', corte: 30, aro: '#2ee86b' },
      plaza: { ciudad: { 'cielo-noche': 'ciudad/cielo-noche.webp' } },
      sonidos: { ambiente: 'sonidos/ambiente.ogg', volumen: 0.5 },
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
    // Un fondo de vídeo tiene que ser un vídeo, y un archivo de la carpeta de la skin
    expect(error({ fondo: { tipo: 'video', url: 'fondo.webp' } })).toContain('mp4');
    expect(error({ fondo: { tipo: 'imagen', url: 'https://otro.sitio/fondo.webp' } })).toContain('carpeta de la skin');
    // Nada fuera de su carpeta
    expect(error({ fondo: { tipo: 'imagen', url: '../doom/fondo.webp' } })).toContain('carpeta de la skin');
    expect(error({ fondo: { tipo: 'imagen', url: '/etc/fondo.webp' } })).toContain('carpeta de la skin');
    expect(error({ fondo: { tipo: 'imagen', url: 'a/../../fondo.webp' } })).toContain('carpeta de la skin');
    expect(error({ plaza: { ciudad: { castillo: 'ciudad/castillo.webp' } } })).toContain('«castillo»');
    expect(error({ plaza: { silla: 'sofa' } })).toContain('tronos');
    expect(error({ plaza: { sillas: { derecha: 'sillas/derecha.webp' } } })).toContain('«derecha»');
    expect(error({ plaza: { sillas: { arriba: 'sillas/arriba.mp3' } } })).toContain('webp');
    expect('error' in prepararDefinicion({ plaza: { silla: 'tronos', halo: '#2ee86b' } })).toBe(false);
    expect(error({ temporada: { desde: '13-01', hasta: '12-01' } })).toContain('mes-día');
  });

  it('el texto tiene que leerse (contraste AA)', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21);
    const r = prepararDefinicion({ paleta: { texto: '#333333', fondo: '#222222' } });
    expect('error' in r && r.error).toContain('no se lee bien');
    expect('error' in prepararDefinicion({ paleta: { texto: '#f0fff0', fondo: '#000000', superficie: '#050805' } })).toBe(false);
  });

  it('el efecto propio: capas de imagen con su giro, movimiento, tamaño y velocidad', () => {
    const propio = {
      capas: [
        { imagen: 'efectos/1-1.png', giro: 'horario', vueltas: 6 },
        { imagen: 'efectos/1-2.webp', giro: 'no', vueltas: 30 },
      ],
      movimiento: 'caer',
      tamano: [20, 60],
      velocidad: 40,
      brillo: true,
    };
    const ok = prepararDefinicion({ efectos: [{ efecto: 'propio', intensidad: 0.5, cuando: 'noche', propio, colores: ['#ffffff'] }] });
    expect('definicion' in ok && ok.definicion.efectos).toEqual([
      { efecto: 'propio', intensidad: 0.5, cuando: 'noche', propio: { ...propio, capas: [propio.capas[0], { imagen: 'efectos/1-2.webp', giro: 'no' }] } },
    ]);
    const error = (p: unknown) => {
      const r = prepararDefinicion({ efectos: [{ efecto: 'propio', intensidad: 0.5, cuando: 'siempre', propio: p }] });
      return 'error' in r ? r.error : null;
    };
    expect(error(undefined)).toContain('imágenes');
    expect(error({ ...propio, capas: [] })).toContain('al menos una imagen');
    expect(error({ ...propio, capas: Array(5).fill(propio.capas[0]) })).toContain('como mucho 4');
    expect(error({ ...propio, capas: [{ imagen: 'efectos/1-1.mp3', giro: 'no' }] })).toContain('carpeta de la skin');
    expect(error({ ...propio, capas: [{ imagen: 'efectos/1-1.png', giro: 'loco' }] })).toContain('gira');
    expect(error({ ...propio, movimiento: 'saltar' })).toContain('se mueve');
    expect(error({ ...propio, tamano: [80, 20] })).toContain('mínimo');
  });

  it('las fuentes: una de la sala por su nombre o un archivo', () => {
    const r = prepararDefinicion({ fuentes: { titulos: 'Cinzel', rotulos: 'Comic Sans' } });
    expect('error' in r && r.error).toMatch(/rótulos/);
    const ok = prepararDefinicion({ fuentes: { titulos: 'Cinzel', rotulos: 'fuentes/rotulos.woff2' } });
    expect('definicion' in ok && ok.definicion.fuentes).toEqual({ titulos: 'Cinzel', rotulos: 'fuentes/rotulos.woff2' });
  });
});

describe('lo que guarda una skin', () => {
  const guardada = (id: string, datos: object, archivos: string[] = [], error?: string) => ({
    id,
    datos,
    archivos: Object.fromEntries(archivos.map((a) => [a, 0])),
    ...(error ? { error } : {}),
  });

  it('su cabecera y lo que cambia, con las rutas de sus archivos', () => {
    const leida = validarSkin(
      guardada('doom', { nombre: 'Doom', publicada: true, fondo: { url: 'fondo.mp4', poster: 'fondo-poster.webp', velo: 0.2 }, manos: { palma: 'manos/palma.webp' } }, ['fondo.mp4', 'fondo-poster.webp', 'manos/palma.webp']),
    );
    expect(leida).toEqual({
      cabecera: { nombre: 'Doom', hereda: 'default', publicada: true },
      // El fondo, sin tipo, el de su archivo
      propia: { fondo: { url: 'fondo.mp4', tipo: 'video', poster: 'fondo-poster.webp', velo: 0.2 }, manos: { palma: 'manos/palma.webp' } },
    });
  });

  it('al guardarla, lo mismo que se lee', () => {
    const cabecera = { nombre: 'Mi Doom', hereda: 'doom', publicada: false };
    const propia = { descripcion: 'La mía', plaza: { ciudad: { sol: 'ciudad/sol.png' } } };
    const datos = datosDeSkin(cabecera, propia);
    expect(datos).toEqual({ nombre: 'Mi Doom', hereda: 'doom', publicada: false, ...propia });
    expect(validarSkin(guardada('mi-doom', datos, ['ciudad/sol.png']))).toEqual({ cabecera, propia });
    // De la de serie no hace falta decirlo
    expect(datosDeSkin({ ...cabecera, hereda: 'default' }, {})).not.toHaveProperty('hereda');
  });

  it('dice por qué no vale: un archivo que falta, lo que no se puede leer, una herencia rara', () => {
    expect(validarSkin(guardada('a', { fuentes: { titulos: 'fuentes/mia.ttf' } }))).toMatchObject({ error: 'Falta el archivo fuentes/mia.ttf.' });
    expect(validarSkin(guardada('a', {}, [], 'no se puede leer'))).toEqual({ cabecera: { nombre: 'a', hereda: 'default', publicada: false }, error: 'no se puede leer' });
    expect(validarSkin(guardada('a', { hereda: '../otra' }))).toMatchObject({ error: expect.stringContaining('hereda') });
    // La de serie no hereda de nadie ni se publica
    expect(validarSkin(guardada('default', { publicada: true }))).toEqual({ cabecera: { nombre: 'default', hereda: null, publicada: false }, propia: {} });
  });

  it('el id sale del nombre', () => {
    expect(idDeNombre('  Navidad en la Cripta ')).toBe('navidad-en-la-cripta');
    expect(idDeNombre('Doom (versión de Ane)')).toBe('doom-version-de-ane');
    expect(idDeNombre('¡¡!!')).toBe('skin');
  });
});

describe('la herencia', () => {
  it('lo suyo encima de lo heredado, por partes; el fondo, los efectos y el resplandor, enteros', () => {
    const madre = {
      descripcion: 'madre',
      temporada: { desde: '12-01', hasta: '12-31' },
      paleta: { acento: '#111111', fondo: '#000000' },
      fondo: { url: 'a.mp4', tipo: 'video' as const, velo: 0.5 },
      plaza: { halo: '#222222', ciudad: { sol: 's.webp', luna: 'l.webp' } },
    };
    const hija = { paleta: { acento: '#333333' }, fondo: { url: 'b.webp', tipo: 'imagen' as const }, plaza: { ciudad: { luna: 'l2.webp' } } };
    expect(fusionar(madre, hija)).toEqual({
      paleta: { acento: '#333333', fondo: '#000000' },
      fondo: { url: 'b.webp', tipo: 'imagen' },
      plaza: { halo: '#222222', ciudad: { sol: 's.webp', luna: 'l2.webp' } },
    });
    expect(procedencias([{ id: 'default', definicion: madre }, { id: 'doom', definicion: hija }])).toEqual({
      'paleta.acento': 'doom',
      'paleta.fondo': 'default',
      fondo: 'doom',
      'plaza.halo': 'default',
      'plaza.ciudad.sol': 'default',
      'plaza.ciudad.luna': 'doom',
    });
  });

  it('la cadena: de la de serie a ella, sin ciclos ni madres que no existen', () => {
    const madres: Record<string, string | null> = { default: null, doom: 'default', mia: 'doom', a: 'b', b: 'a', huerfana: 'nadie' };
    const madre = (id: string) => madres[id];
    expect(cadenaDe('mia', madre)).toEqual(['default', 'doom', 'mia']);
    expect(cadenaDe('a', madre)).toMatchObject({ error: expect.stringContaining('da la vuelta') });
    expect(cadenaDe('huerfana', madre)).toMatchObject({ error: expect.stringContaining('«nadie», que no existe') });
    const larga: Record<string, string | null> = { default: null, s1: 'default', s2: 's1', s3: 's2', s4: 's3', s5: 's4', s6: 's5' };
    expect(cadenaDe('s5', (id) => larga[id])).toHaveLength(6);
    expect(cadenaDe('s6', (id) => larga[id])).toMatchObject({ error: expect.stringContaining('Como mucho') });
  });
});

describe('temporadas', () => {
  it('una temporada puede cruzar el año', () => {
    expect(enTemporada('12-30', { desde: '12-20', hasta: '01-06' })).toBe(true);
    expect(enTemporada('01-03', { desde: '12-20', hasta: '01-06' })).toBe(true);
    expect(enTemporada('02-01', { desde: '12-20', hasta: '01-06' })).toBe(false);
  });

  it('toca la publicada más concreta', () => {
    const skin = (id: string, desde: string, hasta: string, publicada = true) => ({ id, publicada, actualizadaEn: '', definicion: { temporada: { desde, hasta } } });
    const todas = [skin('larga', '12-01', '01-31'), skin('corta', '12-20', '12-26'), skin('oculta', '12-24', '12-25', false)];
    expect(skinDeTemporada(todas, new Date(2026, 11, 24))?.id).toBe('corta');
    expect(skinDeTemporada(todas, new Date(2027, 0, 10))?.id).toBe('larga');
    expect(skinDeTemporada(todas, new Date(2026, 5, 1))).toBeNull();
  });
});

describe('las skins en sus carpetas', () => {
  let raiz: string;
  let repo: string;
  let local: string;
  let servicio: SkinService;
  const escribir = (carpeta: string, ruta: string, datos: string | Buffer) => {
    fs.mkdirSync(path.dirname(path.join(carpeta, ruta)), { recursive: true });
    fs.writeFileSync(path.join(carpeta, ruta), datos);
  };
  const hay = (ruta: string) => fs.existsSync(path.join(local, ruta));

  beforeEach(() => {
    raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'skins-'));
    repo = path.join(raiz, 'repo');
    local = path.join(raiz, 'local');
    // La de serie y Doom vienen con el código
    escribir(repo, 'default/skin.yml', 'nombre: La Secta\nplaza:\n  ciudad:\n    sol: ciudad/sol.webp\nficha:\n  anverso: ficha/anverso.webp\n');
    escribir(repo, 'default/ciudad/sol.webp', WEBP());
    escribir(repo, 'default/ficha/anverso.webp', WEBP());
    escribir(repo, 'doom/skin.yml', 'nombre: Doom\npublicada: true\nplaza:\n  halo: "#2ee86b"\n  ciudad:\n    ciudad-dia: ciudad/ciudad-dia.webp\nmanos:\n  palma: manos/palma.png\n');
    escribir(repo, 'doom/ciudad/ciudad-dia.webp', WEBP());
    escribir(repo, 'doom/manos/palma.png', PNG());
    servicio = new SkinService(new SkinCarpetaRepository(repo, local), new ArchivoSkinCarpetaRepository(repo, local), () => new Date(2026, 11, 24), '/skins-archivos');
  });
  afterEach(() => fs.rmSync(raiz, { recursive: true, force: true }));

  it('el catálogo: las publicadas, sin la de serie; la sala la recibe sin lo de serie y con rutas públicas', async () => {
    expect((await servicio.catalogo()).skins).toEqual([{ id: 'doom', nombre: 'Doom' }]);
    const doom = await servicio.publicada('doom');
    expect(doom?.definicion.plaza?.ciudad).toEqual({ 'ciudad-dia': expect.stringMatching(/^\/skins-archivos\/doom\/ciudad\/ciudad-dia\.webp\?v=\w+$/) });
    expect(doom?.definicion.ficha).toBeUndefined();
    expect(await servicio.publicada('default')).toBeNull();
    expect(await servicio.publicada('../doom')).toBeNull();
  });

  it('las del repositorio no se cambian ni se borran', async () => {
    await expect(servicio.cambiar('doom', { publicada: false })).rejects.toThrow('viene con el código');
    await expect(servicio.borrar('doom')).rejects.toThrow('viene con el código');
    await expect(servicio.subirArchivo('default', PNG())).rejects.toThrow('viene con el código');
    const gestion = await servicio.todas();
    expect(gestion.map((s) => [s.id, s.editable])).toEqual([['default', false], ['doom', false]]);
  });

  it('versionar: hereda todo y cambia solo lo suyo; la sala ve las dos cosas', async () => {
    const mia = await servicio.versionar('doom', 'Doom de Ane');
    expect(mia).toMatchObject({ id: 'doom-de-ane', hereda: 'doom', publicada: false, editable: true, propia: {} });
    expect(mia.heredada.plaza?.halo).toBe('#2ee86b');
    expect(mia.procedencia).toMatchObject({ 'plaza.halo': 'doom', 'plaza.ciudad.ciudad-dia': 'doom', 'plaza.ciudad.sol': 'default', 'manos.palma': 'doom' });
    expect((await servicio.todas()).find((s) => s.id === 'doom')?.hijas).toEqual(['doom-de-ane']);

    // Sube su propia luna y cambia el halo
    const luna = await servicio.subirArchivo('doom-de-ane', PNG());
    expect(luna?.url).toMatch(/^\/skins-archivos\/doom-de-ane\/\.pendiente\/[0-9a-f-]+\.png\?v=/);
    const cambiada = await servicio.cambiar('doom-de-ane', { publicada: true, definicion: { plaza: { halo: '#ff0000', ciudad: { luna: luna!.url } } } });
    expect(cambiada?.propia.plaza?.ciudad?.luna).toMatch(/^\/skins-archivos\/doom-de-ane\/ciudad\/luna\.png\?v=/);
    expect(hay('doom-de-ane/ciudad/luna.png')).toBe(true);
    expect(hay('doom-de-ane/.pendiente')).toBe(false);
    // Lo que guarda dice dónde está
    expect(fs.readFileSync(path.join(local, 'doom-de-ane/skin.yml'), 'utf8')).toContain('luna: ciudad/luna.png');

    const sala = await servicio.publicada('doom-de-ane');
    expect(sala?.definicion.plaza).toEqual({
      halo: '#ff0000',
      ciudad: { 'ciudad-dia': expect.stringContaining('/doom/'), luna: expect.stringContaining('/doom-de-ane/') },
    });
    expect(sala?.definicion.manos?.palma).toContain('/skins-archivos/doom/manos/palma.png');

    // No se borra Doom (es del repo) y Doom no se puede borrar mientras tenga hijas
    await expect(servicio.borrar('doom')).rejects.toThrow();
  });

  it('«usar el heredado»: lo que deja de nombrar se borra de su carpeta', async () => {
    await servicio.versionar('doom', 'Mía');
    const sol = await servicio.subirArchivo('mia', WEBP());
    await servicio.cambiar('mia', { definicion: { plaza: { ciudad: { sol: sol!.url } } } });
    expect(hay('mia/ciudad/sol.webp')).toBe(true);
    const vuelta = await servicio.cambiar('mia', { definicion: {} });
    expect(hay('mia/ciudad/sol.webp')).toBe(false);
    expect(vuelta?.propia).toEqual({});
    // Un archivo de otra skin no se puede poner como suyo
    await expect(servicio.cambiar('mia', { definicion: { plaza: { ciudad: { sol: '/skins-archivos/doom/ciudad/ciudad-dia.webp' } } } })).rejects.toThrow(SkinError);
  });

  it('clonar: una copia entera (archivos incluidos) que ya no sigue a la otra', async () => {
    const clon = await servicio.clonar('doom', 'Doom propio');
    expect(clon).toMatchObject({ id: 'doom-propio', hereda: 'default', publicada: false, editable: true });
    expect(clon?.propia.plaza?.halo).toBe('#2ee86b');
    expect(hay('doom-propio/ciudad/ciudad-dia.webp')).toBe(true);
    expect(hay('doom-propio/manos/palma.png')).toBe(true);
    expect(await servicio.clonar('nadie', 'x')).toBeNull();
  });

  it('nombres que no se repiten, herencia sin vueltas y borrar', async () => {
    await servicio.crear('Navidad');
    await expect(servicio.crear('navidad')).rejects.toThrow('Ya hay una skin');
    await expect(servicio.crear('   ')).rejects.toThrow(SkinError);
    await expect(servicio.crear('Otra', { paleta: { acento: 'rojo' } })).rejects.toThrow(SkinError);
    await servicio.versionar('navidad', 'Navidad 2');
    await expect(servicio.cambiar('navidad', { hereda: 'navidad-2' })).rejects.toThrow('da la vuelta');
    await expect(servicio.cambiar('navidad', { hereda: 'nadie' })).rejects.toThrow('no existe');
    await expect(servicio.borrar('navidad')).rejects.toThrow('heredan de ella Navidad 2');
    expect(await servicio.borrar('navidad-2')).toBe(true);
    expect(await servicio.borrar('navidad')).toBe(true);
    expect(await servicio.cambiar('navidad', { publicada: true })).toBeNull();
  });

  it('una skin con el yml mal no sale en la sala, pero el gestor dice por qué', async () => {
    escribir(local, 'rota/skin.yml', 'nombre: Rota\npublicada: true\npaleta:\n  acento: verde\n');
    escribir(local, 'rota-2/skin.yml', 'nombre: [');
    expect((await servicio.catalogo()).skins.map((s) => s.id)).toEqual(['doom']);
    expect((await servicio.una('rota'))?.error).toContain('#1a2b3c');
    expect((await servicio.una('rota-2'))?.error).toContain('no se puede leer');
  });

  it('el repositorio: lo que se guarda es lo que se lee, con sus archivos y los subidos aparte', async () => {
    const skins = new SkinCarpetaRepository(repo, local);
    const archivos = new ArchivoSkinCarpetaRepository(repo, local);
    await skins.guardar('mia', { nombre: 'Mía', publicada: false, plaza: { halo: '#ff0000' } });
    const subido = await archivos.subir('mia', PNG(), 'png');
    const mia = await skins.leer('mia');
    expect(mia).toMatchObject({ id: 'mia', origen: 'local', datos: { nombre: 'Mía', publicada: false, plaza: { halo: '#ff0000' } }, subidos: [subido] });
    expect(Object.keys(mia!.archivos)).toEqual([subido]);
    await archivos.moverArchivo('mia', subido, 'ciudad/sol.png');
    expect(hay('mia/.pendiente')).toBe(false);
    expect((await skins.leer('mia'))?.subidos).toEqual([]);
    await expect(archivos.borrarArchivo('mia', 'skin.yml')).rejects.toThrow();
    await expect(skins.guardar('doom', {})).rejects.toThrow('viene con el código');
  });
});

describe('las skins que vienen con el código', () => {
  it('todas valen', async () => {
    const servicio = new SkinService(new SkinCarpetaRepository(path.resolve(__dirname, '../../skins'), path.join(os.tmpdir(), 'sin-skins-locales')));
    const todas = await servicio.todas();
    expect(todas.map((s) => s.id)).toContain('default');
    expect(todas.filter((s) => s.error).map((s) => `${s.id}: ${s.error}`)).toEqual([]);
  });
});
