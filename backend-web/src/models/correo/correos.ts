import type { CorreoDto } from '../../dto/correo/CorreoDto';
import type { AnuncioResultadoDto } from '../../dto/plaza/AnuncioResultadoDto';

/**
 * Lo que dicen los correos de la web: a quién van, el asunto y el cuerpo (en HTML
 * y en texto). No envían nada (eso es CorreoModel); los enlaces llevan a `web`,
 * la dirección de la web.
 */

/** Los nombres, títulos y textos los escribe la gente: no se meten en HTML sin escapar. */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** A quién se escribe por su cuenta. */
interface Cuenta {
  email: string;
  username: string;
}

/** El correo para confirmar una cuenta recién registrada. */
export function correoDeConfirmacion(cuenta: Cuenta, token: string, web: string): CorreoDto {
  const enlace = `${web}/confirmar?token=${token}`;
  const texto = [
    `Hola ${cuenta.username},`,
    '',
    'Tu ritual de registro ha comenzado. Para completar el enlace de tu cuenta, confirma tu dirección de correo electrónico abriendo este enlace:',
    '',
    enlace,
    '',
    'El enlace caduca en 24 horas. Pasado ese plazo la cuenta sin confirmar se borra, el nombre de usuario queda libre y tendrás que registrarte de nuevo.',
  ].join('\n');
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ccc; border-radius: 5px; background-color: #121212; color: #ffffff;">
      <h2 style="color: #e53e3e; text-align: center;">Portal de La Secta</h2>
      <p>Hola <strong>${escaparHtml(cuenta.username)}</strong>,</p>
      <p>Tu ritual de registro ha comenzado. Para completar el enlace de tu cuenta y tener acceso total a las Crónicas, por favor confirma tu dirección de correo electrónico haciendo clic en el siguiente botón:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${enlace}" style="background-color: #e53e3e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">Confirmar Cuenta</a>
      </div>
      <p style="color: #a0aec0; font-size: 14px;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
      <p style="color: #a0aec0; font-size: 14px; word-break: break-all;">${enlace}</p>
      <p style="color: #a0aec0; font-size: 14px;">El enlace caduca en 24 horas. Pasado ese plazo la cuenta sin confirmar se borra, el nombre de usuario queda libre y tendrás que registrarte de nuevo.</p>
      <hr style="border: 0; border-top: 1px solid #444; margin: 20px 0;" />
      <p style="color: #718096; font-size: 12px; text-align: center;">Este es un correo automático, por favor no respondas a él.</p>
    </div>
  `;
  return { para: [cuenta.email], asunto: 'Activa tu alma en La Secta - Enlace de Confirmación', html, texto };
}

/** El correo para elegir una contraseña nueva. */
export function correoDeRestablecer(cuenta: Cuenta, token: string, web: string): CorreoDto {
  const enlace = `${web}/restablecer?token=${token}`;
  const texto = [
    `Hola ${cuenta.username},`,
    '',
    'Alguien ha pedido restablecer la contraseña de tu cuenta en La Secta.',
    'Para elegir una nueva, abre este enlace (vale durante una hora y solo una vez):',
    '',
    enlace,
    '',
    'Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.',
  ].join('\n');
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ccc; border-radius: 5px; background-color: #121212; color: #ffffff;">
      <h2 style="color: #e53e3e; text-align: center;">Portal de La Secta</h2>
      <p>Hola <strong>${escaparHtml(cuenta.username)}</strong>,</p>
      <p>Alguien ha pedido restablecer la contraseña de tu cuenta. Para elegir una nueva, pulsa el botón. El enlace vale durante una hora y solo se puede usar una vez.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${enlace}" style="background-color: #e53e3e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">Elegir contraseña nueva</a>
      </div>
      <p style="color: #a0aec0; font-size: 14px;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
      <p style="color: #a0aec0; font-size: 14px; word-break: break-all;">${enlace}</p>
      <p style="color: #a0aec0; font-size: 14px;">Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.</p>
      <hr style="border: 0; border-top: 1px solid #444; margin: 20px 0;" />
      <p style="color: #718096; font-size: 12px; text-align: center;">Este es un correo automático, por favor no respondas a él.</p>
    </div>
  `;
  return { para: [cuenta.email], asunto: 'La Secta · Restablecer tu contraseña', html, texto };
}

/** Una incidencia que ha encontrado el vigilante en el registro de una votación. */
export interface IncidenciaPlaza {
  proposalId: string;
  title?: string;
  problem?: string;
}

/**
 * El aviso de una incidencia en el registro de La Plaza, a quienes administran y a
 * quienes hayan activado los avisos del vigilante en su perfil. No va solo a quien
 * administra: es parte de la garantía del sistema, porque un aviso que solo llega a
 * una persona se puede silenciar sin que nadie lo note.
 */
export function correoDeIncidencias(para: string[], incidencias: IncidenciaPlaza[], web: string): CorreoDto {
  const describir = (i: IncidenciaPlaza) => i.problem ?? 'La comprobación no ha superado la verificación.';
  const texto = [
    'El vigilante ha encontrado una incidencia al comprobar el registro de votaciones:',
    '',
    ...incidencias.map((i) => `- "${i.title ?? i.proposalId}": ${describir(i)}`),
  ].join('\n');
  const lista = incidencias
    .map(
      (i) => `
      <li style="margin-bottom: 12px;">
        <strong style="color:#dfd8c8;">${escaparHtml(i.title ?? i.proposalId)}</strong><br />
        <span style="color:#a69f92;">${escaparHtml(describir(i))}</span><br />
        <a href="${web}/plaza/${encodeURIComponent(i.proposalId)}" style="color:#b19cd9;">Ver la votación</a>
      </li>`,
    )
    .join('');
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #5f1e1e; border-radius: 5px; background-color: #121212; color: #dfd8c8;">
      <h2 style="color: #b19cd9; text-align: center;">La Plaza · Aviso de integridad</h2>
      <p>El vigilante ha encontrado una incidencia al comprobar el registro de votaciones:</p>
      <ul style="padding-left: 18px;">${lista}</ul>
      <p style="color:#a69f92; font-size: 14px;">Puedes descargar el registro completo de cualquier votación desde su página de resultados y comprobarlo por tu cuenta.</p>
      <hr style="border: 0; border-top: 1px solid #3a322c; margin: 20px 0;" />
      <p style="color: #7d766b; font-size: 12px; text-align: center;">Recibes este aviso porque administras La Secta o activaste los avisos del vigilante en tu perfil.</p>
    </div>
  `;
  return { para, asunto: 'La Plaza · Aviso de integridad del registro de votaciones', html, texto };
}

/** Quien recibe el anuncio de un resultado, y si ya recibe los avisos del vigilante. */
export interface DestinatarioAnuncio {
  email: string;
  receivesAlerts: boolean;
}

/**
 * El anuncio del resultado de una votación a toda la comunidad: uno para quienes ya
 * reciben los avisos del vigilante y otro, con una invitación a activarlos, para los
 * demás (cuantas más personas los reciban, más difícil es que un problema pase
 * desapercibido). Sin destinatarios en un grupo, no hay correo para él.
 *
 * Además de informar, es un ancla: cada buzón guarda una copia de la huella final y,
 * en los edictos, del texto aprobado, fuera del alcance del servidor. Si algún día la
 * web mostrara otra cosa, cualquier correo lo demostraría.
 */
export function correosDeResultado(destinatarios: DestinatarioAnuncio[], resultado: AnuncioResultadoDto, web: string): CorreoDto[] {
  const asunto = `La Plaza · ${resultado.outcome === 'aprobada' ? 'Aprobada' : 'Rechazada'}: ${resultado.title}`;
  const conAvisos = destinatarios.filter((d) => d.receivesAlerts).map((d) => d.email);
  const sinAvisos = destinatarios.filter((d) => !d.receivesAlerts).map((d) => d.email);
  return [
    ...(conAvisos.length > 0 ? [{ para: conAvisos, asunto, ...cuerpoDelResultado(resultado, false, web) }] : []),
    ...(sinAvisos.length > 0 ? [{ para: sinAvisos, asunto, ...cuerpoDelResultado(resultado, true, web) }] : []),
  ];
}

function cuerpoDelResultado(resultado: AnuncioResultadoDto, invitarAAvisos: boolean, web: string): { html: string; texto: string } {
  const url = `${web}/plaza/${encodeURIComponent(resultado.proposalId)}`;
  const aprobada = resultado.outcome === 'aprobada';
  const motivo = resultado.closeReason === 'via_rapida' ? 'por vía rápida' : 'al vencer el plazo';
  const cerrada = resultado.closedAt.toISOString();

  const cambio = resultado.change;
  const textoCambio = !cambio
    ? undefined
    : !aprobada
      ? `No cambia el Códice (proponía ${cambio.action} la ${cambio.where}).`
      : cambio.action === 'derogar'
        ? `Queda derogada la ${cambio.where}.`
        : cambio.action === 'crear'
          ? `Nueva norma en la ${cambio.where}:`
          : `Nuevo texto de la ${cambio.where}:`;
  // El texto aprobado va completo: es lo que ancla el Códice en cada buzón.
  const aprobado = aprobada && cambio && cambio.action !== 'derogar' ? cambio : undefined;

  const texto = [
    `Votación: ${resultado.title}`,
    `Resultado: ${resultado.outcome.toUpperCase()} ${motivo}`,
    `Votos: ${resultado.si} a favor, ${resultado.no} en contra (${resultado.participantes} participantes)`,
    `Cerrada: ${cerrada}`,
    ...(textoCambio ? ['', textoCambio] : []),
    ...(aprobado ? ['', aprobado.body ?? '', ...(aprobado.bullets ?? []).map((b) => `  - ${b}`)] : []),
    '',
    `Huella final: ${resultado.finalHash}`,
    ...(resultado.verified
      ? []
      : ['', `ATENCIÓN: el registro no superaba la verificación al anunciarlo. ${resultado.verificationProblem ?? ''}`]),
    '',
    'Guarda este correo: es tu propia copia del resultado. Con la huella final y el',
    'archivo del registro puedes comprobar la votación cuando quieras.',
    ...(invitarAAvisos
      ? [
          '',
          'El vigilante comprueba cada hora que las votaciones y el Códice están en orden.',
          `Si quieres recibir sus avisos, actívalos en tu perfil: ${web}/profile`,
          `Qué es el vigilante: ${web}/plaza/vigilante`,
        ]
      : []),
    '',
    url,
  ].join('\n');

  const acento = aprobada ? '#7fb77e' : '#c96b6b';
  const vinetas = (aprobado?.bullets ?? []).map((b) => `<li>${escaparHtml(b)}</li>`).join('');
  const aprobadoHtml = aprobado
    ? `<blockquote style="margin: 0 0 16px; padding: 10px 14px; border-left: 3px solid #b19cd9; background:#1b1917; white-space: pre-wrap;">${escaparHtml(aprobado.body ?? '')}${vinetas ? `<ul style="margin: 8px 0 0; padding-left: 18px;">${vinetas}</ul>` : ''}</blockquote>`
    : '';
  const invitacionHtml = invitarAAvisos
    ? `<div style="border: 1px solid #3a322c; background:#1b1917; border-radius: 4px; padding: 12px 14px; margin: 16px 0;">
        <p style="margin: 0 0 6px;"><strong>¿Quieres recibir los avisos del vigilante?</strong></p>
        <p style="margin: 0; color:#a69f92; font-size: 14px;">El vigilante comprueba cada hora que las votaciones y el Códice están en orden. Si lo activas en <a href="${web}/profile" style="color:#b19cd9;">tu perfil</a>, solo te escribirá si algo no cuadra. <a href="${web}/plaza/vigilante" style="color:#b19cd9;">Qué es el vigilante</a></p>
      </div>`
    : '';
  const avisoHtml = resultado.verified
    ? ''
    : `<p style="color:#c96b6b;"><strong>Atención:</strong> el registro no superaba la verificación al anunciarlo. ${escaparHtml(resultado.verificationProblem ?? '')}</p>`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #3a322c; border-radius: 5px; background-color: #121212; color: #dfd8c8;">
      <h2 style="color: #b19cd9; text-align: center;">La Plaza · Resultado de la votación</h2>
      <p style="font-size: 18px; margin-bottom: 4px;"><strong>${escaparHtml(resultado.title)}</strong></p>
      <p style="margin-top: 0;">
        <strong style="color:${acento};">${aprobada ? 'Aprobada' : 'Rechazada'}</strong>
        <span style="color:#a69f92;"> ${motivo} · ${resultado.si} a favor, ${resultado.no} en contra · ${resultado.participantes} participantes</span>
      </p>
      ${textoCambio ? `<p>${escaparHtml(textoCambio)}</p>` : ''}
      ${aprobadoHtml}
      <p style="color:#a69f92; font-size: 13px; margin-bottom: 4px;">Huella final del registro:</p>
      <p style="font-family: monospace; font-size: 13px; word-break: break-all; background:#1b1917; padding: 8px; margin-top: 0;">${resultado.finalHash}</p>
      ${avisoHtml}
      <p style="color:#a69f92; font-size: 14px;"><strong>Guarda este correo:</strong> es tu propia copia del resultado. Con la huella final y el archivo del registro puedes comprobar la votación cuando quieras.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${url}" style="background-color: #b19cd9; color: #121212; padding: 10px 20px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">Ver la votación y descargar el registro</a>
      </div>
      ${invitacionHtml}
      <hr style="border: 0; border-top: 1px solid #3a322c; margin: 20px 0;" />
      <p style="color: #7d766b; font-size: 12px; text-align: center;">Este correo se envía a toda la comunidad al cerrarse cada votación. Cerrada el ${cerrada}.</p>
    </div>
  `;
  return { html, texto };
}
