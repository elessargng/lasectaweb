import type { EnvioDespertar } from '../../partida/despertar';
import { identidadDe } from '../../partida/Grimorio';
import type { Jugador } from '../../partida/Jugador';
import type { SalaDeJuego } from '../../SalaDeJuego';
import { FRASES, type NocheRevelada } from '../frases';
import { numeroDe } from '../noche/informacionFalsa';
import { nombreDeAsiento } from '../plazaDeJuego';
import type { Cronica } from './cronica';

/** Cómo se llama a un asiento y a un personaje al contarlo. */
interface Nombres {
  asiento: (id: string) => string;
  personaje: (id: string) => string;
}

/** Un demonio, sea cual sea, es siempre «el demonio» (quién era, lo que creía ser, lo que le enseñaron…), nunca su nombre. */
function nombresDe(juego: SalaDeJuego): Nombres {
  const personaje = (id: string) => {
    const p = juego.partida.guion.personaje(id);
    return p?.tipo === 'demon' ? 'el demonio' : (p?.nombre ?? id);
  };
  return { asiento: (id) => nombreDeAsiento(juego, id), personaje };
}

/** Sus noches en palabras. Del droison solo se cuenta el veneno: el Borracho ya lo dice «creía que era…». */
function nochesReveladas(cronica: Cronica, jugador: Jugador, nombres: Nombres): NocheRevelada[] {
  return (cronica.noches.get(jugador.id) ?? []).map((n) => ({
    noche: n.noche,
    eligio: n.eligio.map((ids) => listaConA(ids.map(nombres.asiento))),
    infos: n.infos.map(({ envio, falsa }) => ({ que: describirInformacion(envio, nombres), falsa })),
    envenenado: n.droison === 'envenenado',
  }));
}

const muerteDe = (cronica: Cronica, jugador: Jugador) => (jugador.muerto ? (cronica.muertes.get(jugador.id) ?? null) : null);

/** Quién era, lo que creía ser y lo que tenía antes de pasar a ser el demonio. */
function quienEra(cronica: Cronica, jugador: Jugador, nombres: Nombres) {
  const ficha = jugador.personaje;
  const identidad = identidadDe(jugador) ?? ficha;
  const antes = cronica.antes.get(jugador.id);
  return {
    personaje: identidad ? nombres.personaje(identidad) : null,
    creia: ficha && identidad && ficha !== identidad ? nombres.personaje(ficha) : null,
    antes: antes ? nombres.personaje(antes) : null,
  };
}

/** Despierta cada noche con su información y murió antes de que acabara la partida: dejó de recibirla. */
function dejoDeRecibir(cronica: Cronica, juego: SalaDeJuego, jugador: Jugador): boolean {
  const ficha = jugador.personaje;
  const muerte = muerteDe(cronica, jugador);
  const conInformacion = (cronica.noches.get(jugador.id) ?? []).some((n) => n.infos.length > 0);
  const cadaNoche = !!ficha && conInformacion && (juego.partida.guion.actual()?.otrasNoches ?? []).includes(ficha);
  return cadaNoche && !!muerte && (muerte.momento === 'noche' || muerte.numero < cronica.ultimaNoche);
}

/** Lo que se cuenta de un asiento al revelar su ficha. */
export function fraseAlRevelar(cronica: Cronica, juego: SalaDeJuego, jugador: Jugador): string {
  const nombres = nombresDe(juego);
  return FRASES.alRevelar({
    nombre: nombres.asiento(jugador.id),
    ...quienEra(cronica, jugador, nombres),
    noches: nochesReveladas(cronica, jugador, nombres),
    muerte: muerteDe(cronica, jugador),
    sinMasInformacion: dejoDeRecibir(cronica, juego, jugador),
  });
}

/** «Ana», «Ana, Luis y Eva» (o con «o»). */
const enLista = (palabras: string[], nexo: 'y' | 'o') =>
  palabras.length <= 1 ? (palabras[0] ?? '') : `${palabras.slice(0, -1).join(', ')} ${nexo} ${palabras[palabras.length - 1]}`;

/** «a Ana», «a Ana y a Luis». */
const listaConA = (nombres: string[]) => enLista(nombres.map((n) => `a ${n}`), 'y');

/** Una información en palabras: «un 1», «un sí», «a Ana o a Luis como Lavandera». */
function describirInformacion(envio: EnvioDespertar, nombres: Nombres): string {
  const n = numeroDe(envio);
  if (n !== null) return `un ${n}`;
  if (envio.ficha === 'si' || envio.ficha === 'no') return envio.ficha === 'si' ? 'un sí' : 'un no';
  if (envio.ficha === 'bueno' || envio.ficha === 'malvado') return `«${envio.ficha}»`;
  const lista = enLista(envio.jugadores.map((id, i) => (i === 0 ? nombres.asiento(id) : `a ${nombres.asiento(id)}`)), 'o');
  const personajes = envio.personajes.map(nombres.personaje).join(' o ');
  return [lista && `a ${lista}`, personajes && `como ${personajes}`].filter(Boolean).join(' ');
}
