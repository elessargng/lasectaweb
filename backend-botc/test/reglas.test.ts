import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SALA_CUENTA_ATRAS_MS } from '../src/models/partida/Nominaciones';
import { SalaDeJuego } from '../src/models/SalaDeJuego';
import { Reglas } from '../src/models/personajes/Reglas';
import type { ContextoReglas, ReglaPersonaje } from '../src/models/personajes/ReglaPersonaje';
import { guionDePrueba, invitado, conSemilla } from './guionDePrueba';
import { Jugador } from '../src/models/partida/Jugador';
import { percepcionReal } from '../src/models/personajes/Percepcion';
import { reclusa } from '../src/models/personajes/reclusa';
import { espia } from '../src/models/personajes/espia';
import { envenenador } from '../src/models/personajes/envenenador';
import type { PersonajeDeGuion } from '../src/models/catalogo/PersonajeDeGuion';
import { objetivoReal } from '../src/models/personajes/Objetivo';
import { REGLAS } from '../src/models/personajes/Reglas';

/** Las reglas de los personajes que cambian la partida, vistas desde fuera (la sala). */

function salaConJugadores(...nombres: string[]) {
  const juego = new SalaDeJuego(conSemilla(1));
  const { sala, partida } = juego;
  partida.preparativos.cambiarGuion(guionDePrueba());
  const ids = nombres.map((nombre, i) => {
    const { id } = sala.participantes.llegadas.conectar(`s-${nombre}`, `c-${nombre}`, invitado(nombre), () => true);
    sala.sentar(id, partida.plaza()[i].id);
    return id;
  });
  const asiento = (i: number) => partida.plaza()[i];
  return { juego, ids, asiento };
}

const alDia = (juego: SalaDeJuego) => {
  const { partida } = juego;
  partida.ciclo.irANoche();
  partida.ciclo.amanecer();
};

const textos = ({ partida }: SalaDeJuego, i: number) => partida.plaza()[i].recordatorios.map((r) => r.texto);

describe('reglas de los personajes', () => {
  describe('votando', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const votar = (juego: SalaDeJuego) => {
      const { partida } = juego;
      partida.nominaciones.votacion.iniciarCuentaAtras(Date.now());
      vi.advanceTimersByTime(SALA_CUENTA_ATRAS_MS);
      vi.advanceTimersByTime(partida.configuracion.actual().segundosPorFicha * 1000 * partida.plaza().length);
    };

    it('la Banshee muerta con su habilidad vota con las dos manos y sin gastar su voto', () => {
      const { juego, ids, asiento } = salaConJugadores('Ana', 'Bea');
      const { sala, partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'banshee');
      alDia(juego);
      expect(partida.manos.votaDoble(ids[0])).toBe(false);
      partida.grimorio.vidas.cambiarVida(asiento(0).id, true);
      partida.grimorio.recordatorios.ponerRecordatorio(asiento(0).id, { personaje: 'banshee', indice: 0, texto: 'Has Ability' });
      partida.grimorio.vidas.cambiarVoto(asiento(0).id, true);
      expect(partida.manos.votaDoble(ids[0])).toBe(true);
      expect(partida.manos.sinVoto(ids[0])).toBe(false);
      partida.juicio.nominar(asiento(1).id, asiento(1).id);
      sala.participantes.manos.levantar(ids[0], true, true);
      votar(juego);
      expect(partida.nominaciones.nominacion()?.votacion?.votos).toBe(2);
      expect(asiento(0).votoGastado).toBe(true);
      partida.grimorio.vidas.cambiarVoto(asiento(0).id, false);
      partida.juicio.nominar(asiento(1).id, asiento(1).id);
      sala.participantes.manos.levantar(ids[0], true);
      votar(juego);
      expect(asiento(0).votoGastado).toBe(false);
    });

    it('con el Voudon vivo, los muertos votan sin gastar su voto', () => {
      const { juego, ids, asiento } = salaConJugadores('Ana', 'Bea');
      const { sala, partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(2).id, 'voudon');
      alDia(juego);
      partida.grimorio.vidas.cambiarVida(asiento(0).id, true);
      partida.juicio.nominar(asiento(1).id, asiento(1).id);
      sala.participantes.manos.levantar(ids[0], true);
      votar(juego);
      expect(partida.nominaciones.nominacion()?.votacion?.votos).toBe(1);
      expect(asiento(0).votoGastado).toBe(false);
    });

    it('con el Voudon muerto se vota como siempre', () => {
      const { juego, ids, asiento } = salaConJugadores('Ana', 'Bea');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(2).id, 'voudon');
      alDia(juego);
      partida.grimorio.vidas.cambiarVida(asiento(2).id, true);
      expect(partida.manos.voudonVivo()).toBe(false);
      expect(partida.manos.sinVoto(ids[1])).toBe(false);
      partida.juicio.nominar(asiento(0).id, asiento(1).id);
      expect(partida.nominaciones.nominacion()?.votosNecesarios).toBe(3);
    });

    it('el Voudon se reconoce también por quien es de verdad («Is The …»)', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'apprentice');
      expect(partida.manos.voudonVivo()).toBe(false);
      partida.grimorio.recordatorios.ponerRecordatorio(asiento(0).id, { personaje: 'voudon', indice: 0, texto: 'Is The Voudon' });
      expect(partida.manos.voudonVivo()).toBe(true);
    });
  });

  describe('nominando', () => {
    /** Ana (asiento 0) nomina a la Virgen (asiento 1), de día; Ana lleva `nominador`. */
    const nominaALaVirgen = (nominador: string, preparar?: (sala: SalaDeJuego, asiento: (i: number) => Jugador) => void) => {
      const { juego, asiento } = salaConJugadores('Ana', 'Bea');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, nominador);
      partida.grimorio.fichas.cambiarPersonaje(asiento(1).id, 'virgin');
      preparar?.(juego, asiento);
      alDia(juego);
      const ejecucion = partida.juicio.nominar(asiento(0).id, asiento(1).id);
      return { juego, asiento, ejecucion };
    };

    it('la primera vez que nominan a la Virgen, un aldeano que la nomina se ejecuta al momento', () => {
      const { juego, asiento, ejecucion } = nominaALaVirgen('chef');
      const { partida } = juego;
      expect(ejecucion).toEqual({ anochece: true, final: null });
      expect(asiento(0).muerto).toBe(true);
      expect(textos(juego, 1)).toEqual(['No Ability']);
      expect(partida.nominaciones.nominacion()).toBeNull();
      expect(partida.fases.actual().momento).toBe('noche');
    });

    it('si quien nomina no es aldeano de verdad (el Borracho), pierde la habilidad sin ejecutar', () => {
      const { juego, asiento, ejecucion } = nominaALaVirgen('chef', (s, a) => s.partida.grimorio.recordatorios.ponerRecordatorio(a(0).id, { personaje: 'drunk', indice: 0, texto: 'Is The Drunk' }));
      const { partida } = juego;
      expect(ejecucion).toBeNull();
      expect(asiento(0).muerto).toBe(false);
      expect(textos(juego, 1)).toEqual(['No Ability']);
      expect(partida.nominaciones.nominacion()).not.toBeNull();
    });

    it('a un forastero (el Santo), un esbirro o un demonio que la nomina no lo ejecuta: solo a los aldeanos', () => {
      for (const nominador of ['saint', 'poisoner', 'imp']) {
        const { juego, asiento, ejecucion } = nominaALaVirgen(nominador);
        const { partida } = juego;
        expect(ejecucion).toBeNull();
        expect(asiento(0).muerto).toBe(false);
        expect(partida.nominaciones.nominacion()).not.toBeNull();
      }
    });

    it('envenenada o siendo el Borracho, la pierde sin ejecutar', () => {
      const envenenada = nominaALaVirgen('chef', (s, a) => s.partida.grimorio.recordatorios.ponerRecordatorio(a(1).id, { personaje: 'poisoner', indice: 0, texto: 'Poisoned' }));
      expect(envenenada.ejecucion).toBeNull();
      expect(textos(envenenada.juego, 1)).toEqual(['Poisoned', 'No Ability']);
      const borracha = nominaALaVirgen('chef', (s, a) => s.partida.grimorio.recordatorios.ponerRecordatorio(a(1).id, { personaje: 'drunk', indice: 0, texto: 'Is The Drunk' }));
      expect(borracha.ejecucion).toBeNull();
    });

    it('si nomina un Espía sano, antes el narrador dice si registra como aldeano (sin nominar hasta entonces)', () => {
      const { juego, asiento, ejecucion } = nominaALaVirgen('spy');
      const { partida } = juego;
      expect(ejecucion).toEqual({ pregunta: 'comoAldeano' });
      expect(partida.nominaciones.nominacion()).toBeNull();
      expect(textos(juego, 1)).toEqual([]);
      expect(partida.juicio.nominar(asiento(0).id, asiento(1).id, { comoAldeano: true })).toEqual({ anochece: true, final: null });
      expect(asiento(0).muerto).toBe(true);
      expect(textos(juego, 1)).toEqual(['No Ability']);
    });

    it('si el Espía no registra como aldeano, o está envenenado, la Virgen la pierde sin ejecutar', () => {
      const noRegistra = nominaALaVirgen('spy');
      const { partida } = noRegistra.juego;
      expect(partida.juicio.nominar(noRegistra.asiento(0).id, noRegistra.asiento(1).id, { comoAldeano: false })).toBeNull();
      expect(partida.nominaciones.nominacion()).not.toBeNull();
      expect(textos(noRegistra.juego, 1)).toEqual(['No Ability']);
      const envenenado = nominaALaVirgen('spy', (s, a) => s.partida.grimorio.recordatorios.ponerRecordatorio(a(0).id, { personaje: 'poisoner', indice: 0, texto: 'Poisoned' }));
      expect(envenenado.ejecucion).toBeNull();
    });

    it('la segunda vez ya no pasa nada', () => {
      const { juego, asiento } = nominaALaVirgen('poisoner');
      const { partida } = juego;
      partida.nominaciones.cerrarNominacion();
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'chef');
      expect(partida.juicio.nominar(asiento(0).id, asiento(1).id)).toBeNull();
      expect(asiento(0).muerto).toBe(false);
    });
  });

  describe('ejecutando', () => {
    it('con el Caníbal vivo, el ejecutado lleva su «Lunch»', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(1).id, 'cannibal');
      alDia(juego);
      partida.ejecuciones.ejecutar(asiento(0).id);
      expect(textos(juego, 0)).toEqual(['Lunch']);
    });

    it('el ejecutado no se pone su propio recordatorio', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'undertaker');
      alDia(juego);
      partida.ejecuciones.ejecutar(asiento(0).id);
      expect(textos(juego, 0)).toEqual([]);
    });

    it('con el Leviatán vivo, solo los buenos ejecutados llevan su recordatorio, y se acumulan', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(6).id, 'leviathan');
      partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'chef');
      partida.grimorio.fichas.cambiarPersonaje(asiento(1).id, 'poisoner');
      partida.grimorio.fichas.cambiarPersonaje(asiento(2).id, 'empath');
      alDia(juego);
      partida.ejecuciones.ejecutar(asiento(0).id);
      partida.ciclo.amanecer();
      partida.ejecuciones.ejecutar(asiento(1).id);
      partida.ciclo.amanecer();
      partida.ejecuciones.ejecutar(asiento(2).id);
      expect([textos(juego, 0), textos(juego, 1), textos(juego, 2)]).toEqual([['Good Player Executed'], [], ['Good Player Executed']]);
    });

    it('con el Carnicero muerto, anochece', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      partida.grimorio.fichas.cambiarPersonaje(asiento(1).id, 'butcher');
      alDia(juego);
      partida.grimorio.vidas.cambiarVida(asiento(1).id, true);
      expect(partida.ejecuciones.ejecutar(asiento(0).id)?.anochece).toBe(true);
    });
  });

  describe('conversando', () => {
    it('con la Institutriz viva, solo con los vecinos', () => {
      const { juego, asiento } = salaConJugadores('Ana');
      const { partida } = juego;
      expect(partida.reglas.voto.soloVecinos()).toBe(false);
      partida.grimorio.fichas.cambiarPersonaje(asiento(3).id, 'matron');
      expect(partida.reglas.voto.soloVecinos()).toBe(true);
      alDia(juego);
      partida.grimorio.vidas.cambiarVida(asiento(3).id, true);
      expect(partida.reglas.voto.soloVecinos()).toBe(false);
    });
  });

  describe('repartiendo', () => {
    it('con el Revolutionary, sus dos asientos reciben personajes del mismo alineamiento', () => {
      const bolsa = ['washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'poisoner', 'imp'];
      const buenos = new Set(bolsa.slice(0, 5));
      for (let vez = 0; vez < 40; vez++) {
        const { juego, asiento } = salaConJugadores();
        const { partida } = juego;
        bolsa.forEach((id) => partida.bolsa.meterOSacar(id));
        partida.grimorio.recordatorios.ponerRecordatorio(asiento(1).id, { personaje: 'revolutionary', indice: 0, texto: 'Used' });
        partida.grimorio.recordatorios.ponerRecordatorio(asiento(4).id, { personaje: 'revolutionary', indice: 0, texto: 'Used' });
        partida.bolsa.reparto.repartir();
        expect(buenos.has(asiento(1).personaje!)).toBe(buenos.has(asiento(4).personaje!));
        expect(asiento(1).personaje).not.toBe(asiento(4).personaje);
      }
    });
  });

  describe("Lil' Monsta", () => {
    /** 7 asientos, sin demonio y con dos esbirros (toca uno: el otro hace de demonio). */
    function partidaLilMonsta() {
      const p = salaConJugadores('Ana', 'Bea', 'Ceci');
      const { partida } = p.juego;
      partida.grimorio.fichas.cambiarPersonaje(p.asiento(0).id, 'poisoner');
      partida.grimorio.fichas.cambiarPersonaje(p.asiento(1).id, 'organgrinder');
      return p;
    }

    it('se puede empezar de noche, sin demonio y con un esbirro de más', () => {
      const { juego, asiento } = partidaLilMonsta();
      const { partida } = juego;
      expect(partida.lilMonsta.esbirros()).toBeNull();
      partida.ciclo.irANoche();
      expect(partida.lilMonsta.esbirros()).toEqual([asiento(0).id, asiento(1).id]);
      partida.grimorio.fichas.cambiarPersonaje(asiento(5).id, 'imp');
      expect(partida.lilMonsta.esbirros()).toBeNull();
    });

    it('cuando los esbirros coinciden, ese lo cuida: se congela y lleva su «Is The Demon»', () => {
      const { juego, ids, asiento } = partidaLilMonsta();
      const { partida } = juego;
      partida.ciclo.irANoche();
      partida.grimorio.recordatorios.ponerRecordatorio(asiento(6).id, { personaje: 'lilmonsta', indice: 0, texto: 'Is The Demon' });
      partida.senales.empezar({ tipo: 'lilmonsta', mensaje: '', segundos: null, senaladores: partida.lilMonsta.esbirros()!, objetivos: [] });
      expect(partida.senales.senalar(ids[0], asiento(2).id)).toBeNull();
      expect(partida.senalamientos.senalamiento()?.congelado).toBe(false);
      expect(partida.senales.senalar(ids[1], asiento(2).id)).toBeNull();
      expect(partida.senalamientos.senalamiento()?.congelado).toBe(true);
      expect(textos(juego, 2)).toEqual(['Is The Demon']);
      expect(textos(juego, 6)).toEqual([]);
    });

    it('si no coinciden, sigue abierto', () => {
      const { juego, ids, asiento } = partidaLilMonsta();
      const { partida } = juego;
      partida.ciclo.irANoche();
      partida.senales.empezar({ tipo: 'lilmonsta', mensaje: '', segundos: null, senaladores: partida.lilMonsta.esbirros()!, objetivos: [] });
      partida.senales.senalar(ids[0], asiento(2).id);
      partida.senales.senalar(ids[1], asiento(3).id);
      expect(partida.senalamientos.senalamiento()?.congelado).toBe(false);
      expect(partida.plaza().some((a) => a.recordatorios.length > 0)).toBe(false);
    });
  });
});

describe('Reglas (cómo se combinan)', () => {
  const asiento = (cambios: Partial<Pick<Jugador, 'muerto' | 'votoGastado' | 'personaje' | 'recordatorios'>> = {}): Jugador =>
    Object.assign(new Jugador(), cambios);
  const ctx: ContextoReglas = {
    azar: conSemilla(1),
    plaza: () => [],
    identidad: (a) => a.personaje,
    alineamiento: () => null,
    personaje: () => undefined,
    personajesDelGuion: () => [],
    percepcion: (a) => percepcionReal(ctx, a),
    objetivo: (a) => objetivoReal(a),
    droison: () => null,
  };

  it('sin reglas: vota quien no es un muerto sin voto, y hace falta la mitad', () => {
    const reglas = new Reglas(ctx, []);
    expect(reglas.voto.puedeVotar(asiento())).toBe(true);
    expect(reglas.voto.puedeVotar(asiento({ muerto: true, votoGastado: true }))).toBe(false);
    expect(reglas.voto.mayoria(7)).toBe(4);
    expect(reglas.voto.valorDelVoto(asiento(), false)).toBe(1);
    expect(reglas.ejecuciones.anocheceTrasEjecutar()).toBe(true);
  });

  it('decide la primera regla que responde; los multiplicadores se combinan', () => {
    const nadie: ReglaPersonaje = { personaje: 'nadie', puedeVotar: () => false, multiplicaVoto: () => 3 };
    const todos: ReglaPersonaje = { personaje: 'todos', puedeVotar: () => true, multiplicaVoto: () => -2 };
    expect(new Reglas(ctx, [nadie, todos]).voto.puedeVotar(asiento())).toBe(false);
    expect(new Reglas(ctx, [todos, nadie]).voto.puedeVotar(asiento())).toBe(true);
    expect(new Reglas(ctx, [nadie, todos]).voto.valorDelVoto(asiento(), false)).toBe(-6);
  });

  it('un personaje nuevo es una regla más, sin tocar la sala', () => {
    const verdugo: ReglaPersonaje = {
      personaje: 'verdugo',
      alEjecutar: () => ({ texto: 'Ajusticiado', unico: true }),
      impideAnochecer: () => true,
    };
    const reglas = new Reglas(ctx, [verdugo]);
    expect(reglas.ejecuciones.recordatoriosAlEjecutar(asiento())).toEqual([{ personaje: 'verdugo', texto: 'Ajusticiado', unico: true }]);
    expect(reglas.ejecuciones.anocheceTrasEjecutar()).toBe(false);
  });
});

describe('Percepción (cómo registra cada uno)', () => {
  const TIPOS: Record<string, string> = { imp: 'demon', baron: 'minion', spy: 'minion', recluse: 'outsider', chef: 'townsfolk', saint: 'outsider' };
  const guion = Object.entries(TIPOS).map(([id, tipo]) => ({ id, tipo }) as PersonajeDeGuion);
  const ctx: ContextoReglas = {
    azar: conSemilla(1),
    plaza: () => [],
    identidad: (a) => a.personaje,
    alineamiento: (a) => (['demon', 'minion'].includes(TIPOS[a.personaje ?? ''] ?? '') ? 'malvado' : 'bueno'),
    personaje: (id) => guion.find((p) => p.id === id),
    personajesDelGuion: () => guion,
    percepcion: (a) => reglas.percepcion(a),
    objetivo: (a) => objetivoReal(a),
    droison: (a) => reglas.droison(a),
  };
  const reglas = new Reglas(ctx, [envenenador, reclusa, espia].flatMap((p) => p.regla ?? []));
  const jugador = (personaje: string, envenenado = false): Jugador =>
    Object.assign(new Jugador(), {
      personaje,
      recordatorios: envenenado ? [{ id: 'r', personaje: 'poisoner', indice: 0, texto: 'Poisoned' }] : [],
    });

  it('sin poder registrar como otra cosa, una sola respuesta: la de verdad', () => {
    const imp = reglas.percepcion(jugador('imp'));
    expect(imp.esDemonio()).toEqual([true]);
    expect(imp.esBueno()).toEqual([false]);
    expect(imp.personaje()).toEqual(['imp']);
    expect(reglas.percepcion(jugador('chef')).esAldeano()).toEqual([true]);
  });

  it('la Reclusa: puede registrar como malvada, esbirro o demonio (la verdad, primero); elige el narrador', () => {
    const r = reglas.percepcion(jugador('recluse'));
    expect(r.esDemonio()).toEqual([false, true]);
    expect(r.esEsbirro()).toEqual([false, true]);
    expect(r.esBueno()).toEqual([true, false]);
    expect(r.esAldeano()).toEqual([false]);
    expect(r.personaje()).toEqual(['recluse', 'imp', 'baron', 'spy']);
  });

  it('el Espía: puede registrar como bueno, aldeano o forastero; nunca como demonio', () => {
    const e = reglas.percepcion(jugador('spy'));
    expect(e.esBueno()).toEqual([false, true]);
    expect(e.esAldeano()).toEqual([false, true]);
    expect(e.esDemonio()).toEqual([false]);
    expect(e.personaje()).toEqual(['spy', 'recluse', 'chef', 'saint']);
  });

  it('envenenados, registran como lo que son', () => {
    expect(reglas.percepcion(jugador('recluse', true)).esDemonio()).toEqual([false]);
    expect(reglas.percepcion(jugador('spy', true)).personaje()).toEqual(['spy']);
  });
});

describe('A quién le llega (quién se salva o lo desvía)', () => {
  let plaza: Jugador[] = [];
  const ctx: ContextoReglas = {
    azar: conSemilla(1),
    plaza: () => plaza,
    identidad: (a) => a.personaje,
    alineamiento: () => 'bueno',
    personaje: () => undefined,
    personajesDelGuion: () => [],
    percepcion: (a) => percepcionReal(ctx, a),
    objetivo: (a) => reglas.objetivo(a),
    droison: (a) => reglas.droison(a),
  };
  const reglas = new Reglas(ctx, REGLAS);
  const envenenado = { id: 'p', personaje: 'poisoner', indice: 0, texto: 'Poisoned' };
  const seguro = { id: 's', personaje: 'monk', indice: 0, texto: 'Safe' };
  const jugador = (personaje: string, recordatorios: Jugador['recordatorios'] = []): Jugador =>
    Object.assign(new Jugador(), { id: personaje, personaje, recordatorios });
  const matar = { origen: 'demonio', personaje: 'imp', efecto: 'matar' } as const;
  const envenenar = { origen: 'demonio', personaje: 'pukka', efecto: 'envenenar' } as const;
  const ejecutar = { origen: 'ejecucion', personaje: null, efecto: 'matar' } as const;
  const a = (j: Jugador, accion: Parameters<ReturnType<typeof reglas.objetivo>['recibe']>[0]) =>
    reglas.objetivo(j).recibe(accion).map((d) => d.a?.personaje ?? null);

  it('sin nadie que lo cambie, le llega a él', () => {
    expect(a(jugador('chef'), matar)).toEqual(['chef']);
  });

  it('con el «Safe» del Monje, no le llega nada de ningún demonio; la ejecución, sí', () => {
    const chef = jugador('chef', [seguro]);
    expect(a(chef, matar)).toEqual([null]);
    expect(a(chef, envenenar)).toEqual([null]);
    expect(a(chef, ejecutar)).toEqual(['chef']);
  });

  it('el Soldado sano se salva del demonio; envenenado, no', () => {
    expect(a(jugador('soldier'), envenenar)).toEqual([null]);
    expect(a(jugador('soldier', [envenenado]), matar)).toEqual(['soldier']);
  });

  it('el Marinero sano no muere de nada; el Bufón sano, la primera vez, tampoco (y gasta su habilidad)', () => {
    expect(a(jugador('sailor'), ejecutar)).toEqual([null]);
    expect(a(jugador('sailor', [envenenado]), ejecutar)).toEqual(['sailor']);
    expect(reglas.objetivo(jugador('fool')).recibe(matar)).toEqual([{ a: null, gasta: { asiento: 'fool', personaje: 'fool', texto: 'No Ability' } }]);
    expect(a(jugador('fool', [{ id: 'n', personaje: 'fool', indice: 0, texto: 'No Ability' }]), ejecutar)).toEqual(['fool']);
    expect(a(jugador('fool', [seguro]), matar)).toEqual([null]);
    expect(reglas.objetivo(jugador('fool', [seguro])).recibe(matar)[0].gasta).toBeUndefined();
  });

  it('al Alcalde sano, el demonio que lo mata puede rebotar a cualquier otro vivo (no a sí mismo); al protegido, no muere nadie', () => {
    const alcalde = jugador('mayor');
    plaza = [jugador('imp'), alcalde, jugador('chef'), jugador('soldier'), jugador('empath', [seguro]), Object.assign(jugador('saint'), { muerto: true })];
    expect(a(alcalde, matar)).toEqual(['mayor', 'chef', null]);
    expect(a(alcalde, envenenar)).toEqual(['mayor']);
    expect(a(alcalde, ejecutar)).toEqual(['mayor']);
    expect(a(jugador('mayor', [envenenado]), matar)).toEqual(['mayor']);
    expect(a(jugador('mayor', [seguro]), matar)).toEqual([null]);
  });
});

describe('al ejecutar, a quién le llega', () => {
  it('el Bufón no muere la primera vez (se le pone su «No Ability»); la segunda, sí. El Marinero, nunca', () => {
    const { juego, asiento } = salaConJugadores('Ana', 'Bea', 'Cris', 'Dani');
    const { partida } = juego;
    partida.grimorio.fichas.cambiarPersonaje(asiento(0).id, 'fool');
    partida.grimorio.fichas.cambiarPersonaje(asiento(1).id, 'sailor');
    alDia(juego);
    partida.ejecuciones.ejecutar(asiento(0).id);
    expect(asiento(0).muerto).toBe(false);
    expect(textos(juego, 0)).toEqual(['No Ability']);
    alDia(juego);
    partida.ejecuciones.ejecutar(asiento(0).id);
    expect(asiento(0).muerto).toBe(true);
    alDia(juego);
    partida.ejecuciones.ejecutar(asiento(1).id);
    expect(asiento(1).muerto).toBe(false);
  });
});
