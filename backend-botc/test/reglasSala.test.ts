import { describe, expect, it } from 'vitest';
import { SalaDeJuego } from '../src/models/SalaDeJuego';
import { porQueNoPuedeEscribir, puedeEscribirA, susurroEntre } from '../src/models/sala/reglasChat';
import { permisosEnConversacion, permisosEnMesa } from '../src/models/sala/video';
import { conSemilla, guionDePrueba, invitado } from './guionDePrueba';

const siempreViva = () => true;

/** Una sala con guion, los jugadores dados sentados en orden y una narradora. */
function sala(...nombres: string[]) {
  const juego = new SalaDeJuego(conSemilla(1));
  const { sala, partida } = juego;
  partida.preparativos.cambiarGuion(guionDePrueba());
  const ids = nombres.map((nombre, i) => {
    const { id } = sala.participantes.llegadas.conectar(`socket-${nombre}`, `cliente-${nombre}`, invitado(nombre), siempreViva);
    expect(sala.sentar(id, partida.plaza()[i].id)).toBeNull();
    return id;
  });
  const { id: nora } = sala.participantes.llegadas.conectar('socket-nora', 'cliente-nora', invitado('Nora'), siempreViva);
  sala.participantes.papeles.cambiarRol(nora, 'narrador');
  const p = (id: string) => sala.participantes.buscar(id)!;
  return { juego, ids, nora, p };
}

describe('los privados entre jugadores', () => {
  it('con «vecinos», solo con el más cercano sentado a cada lado', () => {
    const { juego, ids: [ana, bea, carla, dani], p } = sala('Ana', 'Bea', 'Carla', 'Dani');
    juego.partida.configuracion.cambiar({ mensajes: 'vecinos' });
    expect(puedeEscribirA(juego, p(ana), p(bea))).toBe(true);
    expect(puedeEscribirA(juego, p(ana), p(dani))).toBe(true);
    expect(puedeEscribirA(juego, p(ana), p(carla))).toBe(false);
    expect(porQueNoPuedeEscribir(juego, p(ana), p(carla))).toBe('En esta sala solo se escribe en privado con los vecinos.');
  });

  it('con «todos», con cualquiera; con «ninguno», con nadie, pero con la narradora siempre', () => {
    const { juego, ids: [ana, , carla], nora, p } = sala('Ana', 'Bea', 'Carla', 'Dani');
    juego.partida.configuracion.cambiar({ mensajes: 'todos' });
    expect(puedeEscribirA(juego, p(ana), p(carla))).toBe(true);
    juego.partida.configuracion.cambiar({ mensajes: 'ninguno' });
    expect(puedeEscribirA(juego, p(ana), p(carla))).toBe(false);
    expect(porQueNoPuedeEscribir(juego, p(ana), p(carla))).toBe('En esta sala no se escriben mensajes privados.');
    expect(puedeEscribirA(juego, p(ana), p(nora))).toBe(true);
    expect(puedeEscribirA(juego, p(nora), p(ana))).toBe(true);
    expect(puedeEscribirA(juego, p(ana), p(ana))).toBe(false);
  });

  it('el susurro va de asiento a asiento, más intenso cuanto más largo', () => {
    const { juego, ids: [ana, bea], nora, p } = sala('Ana', 'Bea');
    const plaza = juego.partida.plaza();
    expect(susurroEntre(juego, p(ana), p(bea), 'hola')).toEqual({ desde: plaza[0].id, hasta: plaza[1].id, intensidad: 1 });
    expect(susurroEntre(juego, p(ana), p(bea), 'x'.repeat(200))?.intensidad).toBe(3);
    expect(susurroEntre(juego, p(ana), p(nora), 'hola')).toBeNull();
  });
});

describe('los permisos de vídeo', () => {
  it('en la mesa emiten jugadores y narradores; de noche, sin cámara', () => {
    const { juego, ids: [ana], nora } = sala('Ana');
    expect(permisosEnMesa(juego, ana, undefined)).toEqual({ publicar: true, camara: true, microfono: true });
    expect(permisosEnMesa(juego, nora, undefined)).toEqual({ publicar: true, camara: true, microfono: true });
    juego.partida.ciclo.irANoche();
    expect(permisosEnMesa(juego, ana, undefined)).toEqual({ publicar: true, camara: false, microfono: true });
  });

  it('con el silencio pedido callan los jugadores, no los narradores', () => {
    const { juego, ids: [ana], nora } = sala('Ana');
    juego.partida.preparativos.alternarNpc('hellslibrarian');
    juego.partida.npcs.pedirSilencio(true);
    expect(permisosEnMesa(juego, ana, undefined).microfono).toBe(false);
    expect(permisosEnMesa(juego, nora, undefined).microfono).toBe(true);
    expect(permisosEnConversacion(juego, ana, true)).toEqual({ publicar: true, camara: true, microfono: false });
  });

  it('quien conversa en privado no habla en la mesa; los miembros siguen con cámara si el narrador no las oculta', () => {
    const { juego, ids: [ana, bea, carla] } = sala('Ana', 'Bea', 'Carla');
    const conversacion = { id: 'c', miembros: [ana, bea], oyentes: [carla] };
    expect(permisosEnMesa(juego, ana, conversacion)).toEqual({ publicar: false, camara: false, microfono: false });
    expect(permisosEnMesa(juego, carla, conversacion)).toEqual({ publicar: false, camara: false, microfono: false });
    juego.partida.configuracion.cambiar({ ocultarCamarasConversacion: false });
    expect(permisosEnMesa(juego, ana, conversacion)).toEqual({ publicar: true, camara: true, microfono: false });
    expect(permisosEnMesa(juego, carla, conversacion)).toEqual({ publicar: false, camara: false, microfono: false });
    expect(permisosEnConversacion(juego, carla, false)).toEqual({ publicar: false, camara: false, microfono: false });
  });
});
