import { Request, Response } from 'express';
import { SkinError, SkinService } from '../../services/skins/SkinService';
import { Controlador, Delete, Get, Post, Put } from '@lasecta/backend-comun/controllers/rutas/decoradores';

const NO_EXISTE = { error: 'Esa skin no existe.' };

/** Cómo se contesta: con qué estado si sale bien (200 si no se dice) y qué se dice si falla sin motivo conocido. */
interface Contestacion {
  estado?: number;
  siFalla: string;
}

/** Lo que ha salido bien: con ese estado (204: sin nada más); si no hay resultado (null o false), esa skin no existe (404). */
function mandar(res: Response, estado: number, resultado: unknown): void {
  if (resultado === null || resultado === false) res.status(404).json(NO_EXISTE);
  else if (estado === 204) res.status(204).end();
  else res.status(estado).json(resultado);
}

/**
 * Contesta con lo que devuelve `hacer` (ver mandar). Si lo pedido no vale, un 400 con el
 * motivo; si falla otra cosa, un 500 con `siFalla`.
 */
async function contestar(res: Response, { estado = 200, siFalla }: Contestacion, hacer: () => Promise<unknown>): Promise<void> {
  try {
    mandar(res, estado, await hacer());
  } catch (error) {
    if (error instanceof SkinError) res.status(400).json({ error: error.message });
    else res.status(500).json({ error: siFalla });
  }
}

/** Lo que se puede cambiar de una skin, de lo que llega (lo demás no se mira). */
const cambiosDe = (cuerpo: Record<string, unknown> | undefined) => ({
  nombre: cuerpo?.nombre,
  hereda: cuerpo?.hereda,
  definicion: cuerpo?.definicion,
  publicada: cuerpo?.publicada,
});

/**
 * Las skins de la sala de juego: el catálogo y cada una (para todos) y, para la
 * administración, crearlas, versionarlas, clonarlas, cambiarlas, borrarlas y subir sus archivos.
 */
@Controlador('/skins')
export class SkinController {
  constructor(private skinService = new SkinService()) {}

  @Get('/', { resumen: 'Las skins publicadas y la de temporada que toca hoy', respuesta: 'CatalogoSkinsDto' })
  catalogo = (_req: Request, res: Response): Promise<void> =>
    contestar(res, { siFalla: 'No se pudieron cargar las skins.' }, () => this.skinService.catalogo());

  @Get('/gestion', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Todas las skins, también las que no están publicadas, con lo suyo y lo heredado (solo administración)',
    respuesta: 'SkinGestionDto[]',
  })
  todas = (_req: Request, res: Response): Promise<void> =>
    contestar(res, { siFalla: 'No se pudieron cargar las skins.' }, () => this.skinService.todas());

  @Get('/:id', { resumen: 'Una skin publicada, como la ve la sala', respuesta: 'SkinDto' })
  una = (req: Request, res: Response): Promise<void> =>
    contestar(res, { siFalla: 'No se pudo cargar la skin.' }, () => this.skinService.publicada(String(req.params.id)));

  @Post('/', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Crea una skin sin publicar, que hereda de otra (por defecto, de la de serie) (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  crear = (req: Request, res: Response): Promise<void> =>
    contestar(res, { estado: 201, siFalla: 'No se pudo crear la skin.' }, () => this.skinService.crear(req.body?.nombre, req.body?.definicion ?? {}, req.body?.hereda ?? undefined));

  @Post('/:id/versionar', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Crea una skin que hereda de esa y no cambia nada todavía (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  versionar = (req: Request, res: Response): Promise<void> =>
    contestar(res, { estado: 201, siFalla: 'No se pudo versionar la skin.' }, () => this.skinService.versionar(String(req.params.id), req.body?.nombre));

  @Post('/:id/clonar', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Copia entera una skin (sus archivos y lo que cambia), sin publicar (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  clonar = (req: Request, res: Response): Promise<void> =>
    contestar(res, { estado: 201, siFalla: 'No se pudo clonar la skin.' }, () => this.skinService.clonar(String(req.params.id), req.body?.nombre));

  @Post('/:id/archivos', {
    sesion: 'obligatoria',
    rol: 'admin',
    archivo: 'archivo',
    resumen: 'Sube un archivo para una skin: imagen, vídeo, sonido o fuente; se queda con su nombre al guardarla (solo administración)',
    respuesta: 'RecursoSkinDto',
  })
  subir = (req: Request, res: Response): Promise<void> =>
    contestar(res, { estado: 201, siFalla: 'No se pudo guardar el archivo.' }, () => this.skinService.subirArchivo(String(req.params.id), req.file?.buffer));

  @Put('/:id', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Cambia el nombre, de quién hereda, lo que cambia o si está publicada (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  cambiar = (req: Request, res: Response): Promise<void> =>
    contestar(res, { siFalla: 'No se pudo guardar la skin.' }, () => this.skinService.cambiar(String(req.params.id), cambiosDe(req.body)));

  @Delete('/:id', { sesion: 'obligatoria', rol: 'admin', resumen: 'Borra una skin del gestor, si no hereda ninguna de ella (solo administración)' })
  borrar = (req: Request, res: Response): Promise<void> =>
    contestar(res, { estado: 204, siFalla: 'No se pudo borrar la skin.' }, () => this.skinService.borrar(String(req.params.id)));
}
