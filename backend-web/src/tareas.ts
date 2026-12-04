import { UserService } from './services/usuarios/UserService';
import { CodiceService } from './services/codice/CodiceService';
import { PlazaVigilanteService } from './services/plaza/PlazaVigilanteService';

/** Lo que se hace al arrancar (con la base de datos ya abierta) y lo que se repite después. */
export async function arrancarTareas(): Promise<void> {
  // El administrador inicial, si está configurado
  const usuarios = new UserService();
  await usuarios.sembrarAdministrador();

  // Los registros sin confirmar caducan a las 24 h: se barren al arrancar y
  // cada hora (además de justo antes de registrar, entrar o recuperar).
  const purgarRegistros = () =>
    usuarios.purgeExpiredRegistrations().catch((err) => console.error('Error al purgar registros caducados:', err));
  await purgarRegistros();
  setInterval(purgarRegistros, 60 * 60 * 1000).unref();

  // El Códice fundacional y el vigilante de La Plaza
  await new CodiceService().cargarFundacional();
  new PlazaVigilanteService().start();
}
