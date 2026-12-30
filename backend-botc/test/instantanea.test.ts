import { describe, expect, it } from 'vitest';
import { SalaDeJuego } from '../src/models/SalaDeJuego';
import { BOLSA_DE_SIETE, conSemilla, guionDePrueba, invitado } from './guionDePrueba';

/**
 * La instantánea de la partida (ver MemoriaPartida.instantanea): restaurarla deja la
 * partida exactamente como estaba, sin tocar quién se sienta dónde.
 */

const siempreViva = () => true;

/** Una partida de siete con la bolsa repartida, en la preparación. */
function partidaRepartida() {
  const juego = new SalaDeJuego(conSemilla(3));
  const { sala, partida } = juego;
  partida.preparativos.cambiarGuion(guionDePrueba());
  const ids = ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Fran', 'Gema'].map((nombre, i) => {
    const { id } = sala.participantes.llegadas.conectar(`s-${nombre}`, `c-${nombre}`, invitado(nombre), siempreViva);
    expect(sala.sentar(id, partida.plaza()[i].id)).toBeNull();
    return id;
  });
  expect(partida.bolsa.llenar(BOLSA_DE_SIETE)).toBeNull();
  expect(partida.preparativos.repartirPersonajes()).toBeNull();
  return { juego, ids, asiento: (i: number) => partida.plaza()[i].id };
}

/** Lo que se compara: la instantánea en JSON (el guion, por su nombre: no se copia). */
const comoEstaba = (juego: SalaDeJuego) => {
  const { guion, ...resto } = juego.partida.memoria.instantanea();
  return { guion: guion?.nombre ?? null, ...JSON.parse(JSON.stringify(resto)) };
};

describe('instantánea de la partida', () => {
  it('restaurarla tal cual no cambia nada', () => {
    const { juego } = partidaRepartida();
    const antes = comoEstaba(juego);
    juego.partida.memoria.restaurar(juego.partida.memoria.instantanea());
    expect(comoEstaba(juego)).toEqual(antes);
  });

  it('vuelve a como estaba tras una noche y un día con muertes, recordatorios, despertares, faroles y nominaciones', () => {
    const { juego, asiento } = partidaRepartida();
    const { partida } = juego;
    partida.ciclo.irANoche();
    const foto = partida.memoria.instantanea();
    const antes = comoEstaba(juego);

    // La noche: despertares, recordatorios, una muerte, faroles, una nota
    expect(partida.despertares.despertar(asiento(0))).toBeNull();
    partida.mensajes.delNarrador(asiento(0), { ficha: null, tarjeta: 'tuEres', jugadores: [], personajes: ['chef'], texto: '', alineamiento: null });
    expect(partida.grimorio.recordatorios.elegirRecordatorio(asiento(1), 'poisoner', 0)).toBeNull();
    partida.grimorio.vidas.cambiarVida(asiento(2), true);
    expect(partida.faroles.ponerFarol(0, 'chef')).toBeNull();
    expect(partida.faroles.ponerFarolAsiento(asiento(1), 0, 'empath')).toBeNull();
    expect(partida.grimorio.notas.escribir(asiento(3), 'sospechoso')).toBeNull();
    expect(partida.recordatoriosNoche.cambiar('chef', true)).toBeNull();
    // El día: la muerte se anuncia, se nomina, se marca y se ejecuta
    partida.ciclo.amanecer();
    partida.grimorio.vidas.confirmarMuerte(asiento(2));
    expect(partida.juicio.nominar(asiento(4), asiento(5))).toBeNull();
    expect(partida.juicio.marcar(asiento(5), true, true)).toBeNull();
    expect(partida.ejecuciones.conCalavera(asiento(5))).not.toHaveProperty('error');
    expect(comoEstaba(juego)).not.toEqual(antes);

    partida.memoria.restaurar(foto);
    expect(comoEstaba(juego)).toEqual(antes);
  });

  it('no cambia quién se sienta dónde; un asiento añadido después vuelve como al principio', () => {
    const { juego, ids, asiento } = partidaRepartida();
    const { sala, partida } = juego;
    const foto = partida.memoria.instantanea();
    sala.levantarJugador(ids[0]);
    expect(sala.plaza.anadirAsiento()).toBeNull();
    const nuevo = partida.plaza()[partida.plaza().length - 1].id;
    partida.grimorio.fichas.cambiarPersonaje(nuevo, 'chef');
    partida.memoria.restaurar(foto);
    expect(partida.plaza()[0].participanteId).toBeNull();
    expect(partida.plaza().find((a) => a.id === asiento(0))?.personaje).not.toBeNull();
    expect(partida.plaza().find((a) => a.id === nuevo)?.personaje).toBeNull();
  });

  it('la instantánea es una copia: lo que cambia después no la toca', () => {
    const { juego, asiento } = partidaRepartida();
    const { partida } = juego;
    const foto = partida.memoria.instantanea();
    const enJson = JSON.stringify({ ...foto, guion: null });
    partida.grimorio.vidas.cambiarVida(asiento(0), true);
    expect(partida.grimorio.recordatorios.elegirRecordatorio(asiento(1), 'poisoner', 0)).toBeNull();
    expect(JSON.stringify({ ...foto, guion: null })).toEqual(enJson);
  });
});
