import { afterEach, describe, expect, it } from 'vitest';
import type { MensajeChatDto } from '../src/dto/chat/MensajeChatDto';
import { motivoNombreInvalido } from '../src/models/salas/nombreDeSala';
import { MemoriaPartidaEnCursoRepository } from '../src/repositories/memoria/sala/MemoriaPartidaEnCursoRepository';
import { MemoriaSalaRepository } from '../src/repositories/memoria/sala/MemoriaSalaRepository';
import { SalasError, SalasService, type SalaAbierta } from '../src/services/sala/SalasService';
import { Arnes, SALA_DE_PRUEBA } from './arnes';

/**
 * Varias salas a la vez: cada una con su nombre (el de su enlace), su plaza, su
 * partida y su chat. Lo que pasa en una no llega a las demás. Se crean a mano,
 * sobreviven a un reinicio y se cierran solas cuando llevan un rato sin nadie.
 */

let arnes: Arnes | null = null;
afterEach(async () => {
  await arnes?.cerrar();
  arnes = null;
});

describe('el nombre de una sala', () => {
  it('vale con minúsculas, números y guiones sueltos, de 3 a 30 caracteres', () => {
    for (const nombre of ['la-secta', 'sala2', 'los-lunes-a-las-10', 'abc']) expect(motivoNombreInvalido(nombre), nombre).toBeNull();
  });

  it('no vale con espacios, mayúsculas, tildes, símbolos, guiones al borde o dobles, ni corto o largo', () => {
    const malos = ['', 'ab', 'a'.repeat(31), 'La-Secta', 'mi sala', 'canción', 'sala_1', 'sala/1', '-sala', 'sala-', 'la--secta', 'sala.html', 42, null];
    for (const nombre of malos) expect(motivoNombreInvalido(nombre), String(nombre)).not.toBeNull();
  });

  it('no puede ser una ruta del servidor de juego (/botc/api, /botc/uploads…)', () => {
    for (const nombre of ['api', 'uploads', 'skins-archivos', 'docs']) expect(motivoNombreInvalido(nombre)).toMatch(/reservado/);
  });
});

describe('varias salas a la vez', () => {
  it('cada sala tiene su plaza y su partida: lo que pasa en una no llega a la otra', async () => {
    arnes = await Arnes.crear();
    await arnes.salas.crear('otra', 'nora');
    const nora = await arnes.entrar('Nora');
    const olga = await arnes.entrar('Olga', { sala: 'otra' });
    const recibidosOlga = olga.recibidos;

    await arnes.accion(nora, 'sala:hacerseNarrador');
    await arnes.hacer(nora, 'preparacion:guion', { predeterminado: 'prueba' });
    await arnes.accion(nora, 'sala:asientos', { cambio: 'añadir' });

    expect(nora.estado.participantes.map((p) => p.nombre)).toEqual(['Nora']);
    expect(olga.estado.participantes.map((p) => p.nombre)).toEqual(['Olga']);
    expect(olga.recibidos).toBe(recibidosOlga);
    // En la otra sala nadie narra: Olga también puede
    await arnes.accion(olga, 'sala:hacerseNarrador');
    expect(arnes.salas.buscar('otra')!.juego.partida.guion.actual()).toBeNull();
  });

  it('el guion y el chat de una sala solo les llegan a los suyos', async () => {
    arnes = await Arnes.crear();
    await arnes.salas.crear('otra', 'nora');
    const nora = await arnes.entrar('Nora');
    const olga = await arnes.entrar('Olga', { sala: 'otra' });
    const guiones: unknown[] = [];
    const mensajes: MensajeChatDto[] = [];
    olga.socket.on('sala:guion', (g) => guiones.push(g));
    olga.socket.on('chat:mensaje', (m: MensajeChatDto) => mensajes.push(m));
    const deNora: MensajeChatDto[] = [];
    nora.socket.on('chat:mensaje', (m: MensajeChatDto) => deNora.push(m));

    await arnes.accion(nora, 'sala:hacerseNarrador');
    await arnes.hacer(nora, 'preparacion:guion', { predeterminado: 'prueba' });
    expect(await arnes.consultar(nora, 'chat:enviar', { para: 'general', texto: 'Hola, plaza' })).toMatchObject({ ok: true });
    // Algo en la otra sala, para dar tiempo a que llegara lo que no tiene que llegar
    await arnes.accion(olga, 'sala:hacerseNarrador');

    expect(deNora.map((m) => m.texto)).toEqual(['Hola, plaza']);
    expect(guiones).toEqual([]);
    expect(mensajes).toEqual([]);
  });

  it('dos invitados pueden llamarse igual en salas distintas, pero no en la misma', async () => {
    arnes = await Arnes.crear();
    await arnes.salas.crear('otra', 'nora');
    await arnes.entrar('Ana');
    await arnes.entrar('Ana', { sala: 'otra' });
    const repetida = arnes.conectar({ nombre: 'Ana', clienteId: 'otro-navegador' });
    const error = await new Promise<Error>((resolver) => repetida.on('connect_error', resolver));
    expect(error.message).toBe('NOMBRE_OCUPADO');
  });

  it('a una sala que no existe (o sin decir cuál) no se entra: SALA_NO_EXISTE', async () => {
    arnes = await Arnes.crear();
    for (const sala of ['no-existe', undefined, 7]) {
      const socket = arnes.conectar({ nombre: 'Ana', sala });
      const error = await new Promise<Error>((resolver) => socket.on('connect_error', resolver));
      expect(error.message, String(sala)).toBe('SALA_NO_EXISTE');
    }
  });

  it('la lista dice de cada sala cuántos juegan, por dónde va la partida y con qué guion', async () => {
    arnes = await Arnes.crear();
    await arnes.salas.crear('otra', 'nora');
    const nora = await arnes.entrar('Nora');
    const ana = await arnes.entrar('Ana');
    await arnes.accion(nora, 'sala:hacerseNarrador');
    await arnes.hacer(nora, 'preparacion:guion', { predeterminado: 'prueba' });
    await arnes.accion(ana, 'sala:sentarse', { jugadorId: nora.estado.plaza[0].id });
    await arnes.hacer(nora, 'fase:noche');

    expect(arnes.salas.resumenes()).toEqual([
      { nombre: SALA_DE_PRUEBA, jugadores: 1, asientos: 7, fase: { momento: 'noche', numero: 1 }, guion: 'Guion de prueba' },
      { nombre: 'otra', jugadores: 0, asientos: 7, fase: { momento: 'preparacion', numero: 0 }, guion: null },
    ]);
  });
});

describe('crear una sala', () => {
  it('no se puede con un nombre que no vale, repetido, ni si ya no caben más', async () => {
    arnes = await Arnes.crear({ maximoSalas: 2 });
    await expect(arnes.salas.crear('Mi Sala', 'nora')).rejects.toMatchObject({ motivo: 'invalido' });
    await expect(arnes.salas.crear(SALA_DE_PRUEBA, 'nora')).rejects.toMatchObject({ motivo: 'ocupado', message: 'Ya hay una sala con ese nombre.' });
    await arnes.salas.crear('otra', 'nora');
    await expect(arnes.salas.crear('una-mas', 'nora')).rejects.toBeInstanceOf(SalasError);
    expect(arnes.salas.resumenes().map((s) => s.nombre)).toEqual([SALA_DE_PRUEBA, 'otra']);
  });
});

/** Una sala de mentira: solo apunta lo que le piden. */
class SalaFalsa implements SalaAbierta {
  cerrada = false;
  recuperada = false;
  desde: number | null = 0;
  constructor(readonly nombre: string) {}
  estrenar = async () => {};
  recuperar = async () => (this.recuperada = true);
  guardarAhora = async () => {};
  cerrar = async () => void (this.cerrada = true);
  resumen = () => ({ nombre: this.nombre, jugadores: 0, asientos: 7, fase: { momento: 'preparacion' as const, numero: 0 }, guion: null });
  vaciaDesde = () => this.desde;
}

describe('las salas abiertas', () => {
  const HORA = 60 * 60 * 1000;
  const config = { maximo: 4, vaciaMs: 2 * HORA, cronLimpieza: '' };
  const salasCon = (bd: MemoriaSalaRepository) => new SalasService((nombre) => new SalaFalsa(nombre), bd, config);

  it('tras un reinicio se vuelven a abrir las que había, cada una con su partida', async () => {
    const bd = new MemoriaSalaRepository();
    const antes = salasCon(bd);
    await antes.crear('una', 'nora');
    await antes.crear('dos', 'olga');

    const despues = salasCon(bd);
    await despues.recuperarTodas();
    expect(despues.resumenes().map((s) => s.nombre)).toEqual(['una', 'dos']);
    expect(despues.buscar('una')!.recuperada).toBe(true);
  });

  it('la que lleva dos horas sin nadie se cierra y se borra: su nombre queda libre', async () => {
    const bd = new MemoriaSalaRepository();
    const salas = salasCon(bd);
    await salas.crear('vacia', 'nora');
    await salas.crear('recien-vacia', 'nora');
    await salas.crear('con-gente', 'nora');
    const vacia = salas.buscar('vacia')!;
    salas.buscar('recien-vacia')!.desde = HORA;
    salas.buscar('con-gente')!.desde = null;

    await salas.limpiarVacias(2 * HORA);
    expect(vacia.cerrada).toBe(true);
    expect(salas.resumenes().map((s) => s.nombre)).toEqual(['recien-vacia', 'con-gente']);
    expect((await bd.todas()).map((s) => s.nombre)).toEqual(['recien-vacia', 'con-gente']);
    await salas.crear('vacia', 'olga');
  });

  it('una sala sabe desde cuándo no hay nadie conectado, y cerrada ya no se guarda', async () => {
    const partidas = new MemoriaPartidaEnCursoRepository();
    arnes = await Arnes.crear({ partidaEnCurso: partidas });
    const sala = arnes.servicio;
    expect(sala.vaciaDesde()).not.toBeNull();
    const nora = await arnes.entrar('Nora');
    expect(sala.vaciaDesde()).toBeNull();
    nora.socket.disconnect();
    await expect.poll(() => sala.vaciaDesde()).not.toBeNull();

    await sala.cerrar();
    await sala.guardarAhora();
    expect(await partidas.leer(SALA_DE_PRUEBA)).toBeNull();
  });
});
