import { describe, expect, it } from 'vitest';
import { falso } from '@lasecta/backend-comun/pruebas/falso';
import { montarArbol } from '../src/models/web/biblioteca/arbol';
import { accesoAlCambiar, accesoNuevo, contextoDeAcceso, motivoSinAcceso } from '../src/models/web/biblioteca/libraryAccess';
import {
  comprobarCambioDeSeccion,
  comprobarDocumentoNuevo,
  comprobarEnlaceNuevo,
  comprobarPartidaNueva,
  comprobarSeccionNueva,
  comprobarVersionNueva,
  documentoNuevo,
  enlaceNuevo
} from '../src/models/web/biblioteca/gestion';
import { prepararPovs } from '../src/models/web/biblioteca/povs';
import { idVideoYoutube, tipoDeEnlace } from '../src/models/web/biblioteca/youtube';
import { LibraryService } from '../src/services/web/biblioteca/LibraryService';
import type { ILibraryItemRepository } from '../src/interfaces/repositories/web/biblioteca/ILibraryItemRepository';
import type { ILibraryDocumentRepository } from '../src/interfaces/repositories/web/biblioteca/ILibraryDocumentRepository';
import type { ILibraryLinkRepository } from '../src/interfaces/repositories/web/biblioteca/ILibraryLinkRepository';
import type { ILibraryPovMatchRepository } from '../src/interfaces/repositories/web/biblioteca/ILibraryPovMatchRepository';
import type { IArchivoBibliotecaRepository } from '../src/interfaces/repositories/web/biblioteca/IArchivoBibliotecaRepository';
import type { IUserRepository } from '../src/interfaces/repositories/web/usuarios/IUserRepository';
import type { LibrarySectionDto } from '../src/dto/web/biblioteca/LibrarySectionDto';
import type { BaseLibraryItemDto } from '../src/dto/web/biblioteca/BaseLibraryItemDto';
import type { LibraryLinkDto } from '../src/dto/web/biblioteca/LibraryLinkDto';
import type { CambiosEnlaceDto } from '../src/dto/web/biblioteca/CambiosEnlaceDto';
import type { NuevaSeccionDto } from '../src/dto/web/biblioteca/NuevaSeccionDto';
import type { UserDto } from '../src/dto/web/usuarios/UserDto';

const seccion = (id: string, parentId: string | null, extra: Partial<LibrarySectionDto> = {}): LibrarySectionDto => ({
  id, name: id, parentId, position: 0, createdAt: '2026-01-01', accessLevel: 'all', allowedRoles: [], ...extra,
});
const elemento = (id: string, sectionId: string, extra: Partial<BaseLibraryItemDto> = {}): BaseLibraryItemDto => ({
  id, sectionId, itemType: 'document', title: id, position: 0, createdAt: '2026-01-01', ...extra,
});
const VIDEO = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

describe('las reglas de La Biblioteca (models/web/biblioteca)', () => {
  it('el árbol esconde en cascada: si no ves la carpeta, no ves nada debajo', () => {
    const contenido = {
      secciones: [seccion('raiz', null), seccion('socios', 'raiz', { accessLevel: 'registered' }), seccion('dentro', 'socios')],
      elementos: [elemento('doc', 'raiz'), elemento('oculto', 'dentro'), elemento('privado', 'raiz', { accessLevel: 'roles', allowedRoles: ['narrador'] })],
      enlaces: [],
      partidas: [],
      versiones: [{ id: 'v1', documentId: 'doc', label: 'PDF', filename: 'a.pdf', originalFilename: 'a.pdf', mimeType: 'application/pdf', fileSize: 1, createdAt: '2026-01-01' }],
    };

    const anonimo = montarArbol(contenido, contextoDeAcceso());
    expect(anonimo.map((s) => s.id)).toEqual(['raiz']);
    expect(anonimo[0].subsections).toEqual([]);
    expect(anonimo[0].items!.map((i) => i.id)).toEqual(['doc']);
    expect(anonimo[0].items![0]).toMatchObject({ itemType: 'document', versions: [{ id: 'v1' }] });
    expect(anonimo[0].hasSubDocuments).toBe(true);

    const narrador = montarArbol(contenido, contextoDeAcceso(['narrador']));
    expect(narrador[0].items!.map((i) => i.id)).toEqual(['doc', 'privado']);
    expect(narrador[0].subsections![0].subsections![0].items!.map((i) => i.id)).toEqual(['oculto']);
  });

  it('un enlace de YouTube lleva el id de su vídeo y su miniatura; los demás son normales', () => {
    expect(idVideoYoutube(VIDEO)).toBe('dQw4w9WgXcQ');
    expect(tipoDeEnlace(VIDEO)).toEqual({ linkType: 'youtube', thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg' });
    expect(tipoDeEnlace('https://lasecta.es')).toEqual({ linkType: 'normal' });
  });

  it('los POV se comprueban y se completan (id, posición, bando y tipo por defecto)', () => {
    expect(() => prepararPovs([{ name: ' ', character: 'Imp', characterType: 'demonio', initialAlignment: 'malo', youtubeUrl: VIDEO }], () => 'x'))
      .toThrow('El nombre del jugador en el POV #1 es obligatorio.');
    const [pov] = prepararPovs([{ name: ' Ana ', character: 'Chef', youtubeUrl: VIDEO } as never], () => 'nuevo');
    expect(pov).toEqual({
      id: 'nuevo', name: 'Ana', sectaUserId: null, initialAlignment: 'bueno', character: 'Chef', characterType: 'aldeano',
      youtubeUrl: VIDEO, youtubeId: 'dQw4w9WgXcQ', position: 0,
    });
  });

  it('los roles solo se guardan cuando el acceso es por roles, al crear y al cambiar', () => {
    expect(accesoNuevo({})).toEqual({ accessLevel: 'all', allowedRoles: [] });
    expect(accesoNuevo({ accessLevel: 'registered', allowedRoles: ['narrador'] })).toEqual({ accessLevel: 'registered', allowedRoles: [] });
    expect(accesoNuevo({ accessLevel: 'roles', allowedRoles: ['narrador'] })).toEqual({ accessLevel: 'roles', allowedRoles: ['narrador'] });

    const porRoles = { accessLevel: 'roles' as const, allowedRoles: ['narrador'] };
    expect(accesoAlCambiar(porRoles, {})).toEqual({ accessLevel: undefined, allowedRoles: undefined });
    expect(accesoAlCambiar(porRoles, { allowedRoles: ['editor'] }).allowedRoles).toEqual(['editor']);
    expect(accesoAlCambiar(porRoles, { accessLevel: 'all' }).allowedRoles).toEqual([]);
    expect(accesoAlCambiar({ accessLevel: 'all' }, { allowedRoles: ['editor'] }).allowedRoles).toEqual([]);
    // De un documento, un enlace o una partida, igual que de una sección
    expect(documentoNuevo({ title: ' D ', sectionId: 's', label: 'PDF', allowedRoles: ['narrador'] }, 'd')).toMatchObject({ title: 'D', allowedRoles: [] });
  });

  it('para abrir un documento o una partida hay que poder verlo a él y a su carpeta', () => {
    const secciones = [seccion('raiz', null, { accessLevel: 'registered' }), seccion('libre', null)];
    const anonimo = contextoDeAcceso();
    expect(motivoSinAcceso({ sectionId: 'libre' }, secciones, anonimo, 'documento')).toBeNull();
    expect(motivoSinAcceso({ sectionId: 'raiz' }, secciones, anonimo, 'documento'))
      .toBe('No tienes permisos suficientes para acceder a este documento. Debes iniciar sesión.');
    expect(motivoSinAcceso({ sectionId: 'libre', accessLevel: 'roles', allowedRoles: ['narrador'] }, secciones, contextoDeAcceso(['editor']), 'partida'))
      .toBe('No tienes permisos suficientes para acceder a esta partida POV.');
    expect(motivoSinAcceso({ sectionId: 'raiz', accessLevel: 'registered' }, secciones, anonimo, 'partida'))
      .toBe('No tienes permisos suficientes para acceder a esta partida POV. Debes iniciar sesión.');
  });

  it('cada elemento nuevo pide lo suyo', () => {
    expect(() => comprobarSeccionNueva({ name: ' ' })).toThrow('El nombre de la sección');
    expect(() => comprobarCambioDeSeccion('s', { parentId: 's' })).toThrow('su propio padre');
    expect(() => comprobarDocumentoNuevo({ title: 'D', sectionId: 's', label: 'PDF' }, undefined)).toThrow('al menos una versión');
    expect(() => comprobarVersionNueva(' ', { filename: 'a', originalname: 'a', mimetype: 'x', size: 1 })).toThrow('etiqueta');
    expect(() => comprobarEnlaceNuevo({ title: 'E', url: ' ', sectionId: 's' })).toThrow('URL');
    expect(() => comprobarPartidaNueva({ title: 'P', povs: [] } as never)).toThrow('sección para la partida POV');
    expect(enlaceNuevo({ title: 'V', url: ` ${VIDEO} `, sectionId: 's' }, 'e')).toMatchObject({ url: VIDEO, linkType: 'youtube', position: 0 });
  });
});

describe('LibraryService', () => {
  const admin = { id: 'admin', roles: ['admin'] } as UserDto;
  const usuarios = falso<IUserRepository>({ findById: async (id) => (id === 'admin' ? admin : undefined) });

  it('solo un administrador crea secciones; sin nivel «roles», los roles no se guardan', async () => {
    const creadas: NuevaSeccionDto[] = [];
    const secciones = falso<ILibraryItemRepository>({
      createSection: async (s) => { creadas.push(s); return seccion(s.id, s.parentId); },
    });
    const servicio = new LibraryService(secciones, falso({}), falso({}), falso({}), usuarios, falso({}));

    await expect(servicio.createSection('nadie', { name: 'X' })).rejects.toThrow('No tienes permisos de Administrador');
    await servicio.createSection('admin', { name: '  Reglas ', accessLevel: 'registered', allowedRoles: ['narrador'], icon: ' libro ' });
    expect(creadas[0]).toMatchObject({ name: 'Reglas', parentId: null, position: 0, accessLevel: 'registered', allowedRoles: [], icon: 'libro' });
  });

  it('al cambiar la URL de un enlace cambia su tipo; si no cambia, se queda el que tenía', async () => {
    const actual: LibraryLinkDto = {
      ...elemento('e1', 's1'), itemType: 'link', url: 'https://lasecta.es', linkType: 'normal',
    };
    const cambios: CambiosEnlaceDto[] = [];
    const enlaces = falso<ILibraryLinkRepository>({
      getLinkById: async () => actual,
      updateLink: async (_id, c) => { cambios.push(c); return actual; },
    });
    const servicio = new LibraryService(falso({}), falso({}), enlaces, falso({}), usuarios, falso({}));

    await servicio.updateLink('admin', 'e1', { url: ` ${VIDEO} ` });
    expect(cambios[0]).toMatchObject({ url: VIDEO, linkType: 'youtube', thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg' });
    await servicio.updateLink('admin', 'e1', { title: ' Nuevo ' });
    expect(cambios[1]).toMatchObject({ url: 'https://lasecta.es', linkType: 'normal', title: 'Nuevo' });
  });

  it('para descargar una versión, su archivo tiene que estar en la carpeta de la biblioteca', async () => {
    const version = { id: 'v1', documentId: 'd1', label: 'PDF', filename: 'doc-1.pdf', originalFilename: 'Reglas.pdf', mimeType: 'application/pdf', fileSize: 1, createdAt: '' };
    const documentos = falso<ILibraryDocumentRepository>({
      getVersionById: async () => version,
      getDocumentById: async () => ({ ...elemento('d1', 's1'), itemType: 'document', versions: [version] }),
    });
    const secciones = falso<ILibraryItemRepository>({ getAllSections: async () => [seccion('s1', null)] });
    const conArchivo = new Set(['doc-1.pdf']);
    const archivos = falso<IArchivoBibliotecaRepository>({ buscar: (n) => (conArchivo.has(n) ? `/biblioteca/${n}` : null) });
    const servicio = new LibraryService(secciones, documentos, falso({}), falso<ILibraryPovMatchRepository>({}), usuarios, archivos);

    expect(await servicio.getVersionDownloadInfo('v1')).toEqual({
      absolutePath: '/biblioteca/doc-1.pdf', originalFilename: 'Reglas.pdf', mimeType: 'application/pdf',
    });
    conArchivo.clear();
    await expect(servicio.getVersionDownloadInfo('v1')).rejects.toThrow('El archivo físico del documento no se encuentra en el servidor.');
  });
});
