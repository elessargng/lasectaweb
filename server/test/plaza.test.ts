import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SqliteConexionBD } from '@lasecta/backend-comun/database/sqlite/SqliteConexionBD';
import { migrar } from '../src/database/sqlite/migraciones';
import { PlazaRepository } from '../src/repositories/sqlite/web/plaza/PlazaRepository';
import { CodiceRepository } from '../src/repositories/sqlite/web/codice/CodiceRepository';
import { PlazaService } from '../src/services/web/plaza/PlazaService';
import { CodiceService } from '../src/services/web/codice/CodiceService';
import {
  computeProposalContentHash, computeTally, deriveTokens, generateSeal, GENESIS_HASH, verifyChain, verifyVersionChain,
} from '../src/models/web/plaza/ledger';
import {
  apertura, diaDeParticipacion, entradaDeAnulacion, entradaDeCierre, entradaDeVoto, huellaDelEnunciado,
} from '../src/models/web/plaza/cadena';
import { mismasCondiciones, posicionDeReferencia, siguienteReferencia, versionSiguiente, versionVigente } from '../src/models/web/codice/versiones';
import { derogacion, motivoParaNoAplicar, problemaAlCrear, problemaAlModificar } from '../src/models/web/codice/aplicacion';
import { anotarRespaldos, problemaDeAnclas, votacionesQueRespaldan } from '../src/models/web/codice/verificacion';
import { normaFundacional, textosFundacionales } from '../src/models/web/codice/fundacional';
import type { RuleWithHistoryDto } from '../src/dto/web/codice/RuleWithHistoryDto';
import { bloqueaViaRapida, cierreQueToca, plazoDe } from '../src/models/web/plaza/cierre';
import { comprobacionDeSello, comprobarConvocatoria, nuevaPropuesta } from '../src/models/web/plaza/propuesta';
import { problemaDelCuadre, problemaDelEnunciado, problemaDelResultado } from '../src/models/web/plaza/verificacion';
import type { ProposalDto } from '../src/dto/web/plaza/ProposalDto';
import type { LedgerEntryDto } from '../src/dto/web/plaza/LedgerEntryDto';

const DIA = 24 * 60 * 60 * 1000;
const propuesta: ProposalDto = {
  id: 'p1', authorId: 'u1', title: 'Título', description: 'Descripción', kind: 'edicto', mode: 'secreto',
  status: 'abierta', createdAt: new Date('2026-01-01T10:00:00Z'), deadlineAt: new Date('2026-01-15T10:00:00Z'), fastTrackBlocked: false,
};
const objetivo = { targetAction: 'modificar' as const, targetRuleId: 'r1', proposedBody: 'Texto', proposedBullets: ['a', 'b'] };

describe('la cadena de La Plaza (models/web/plaza/cadena)', () => {
  it('la apertura arranca de la huella génesis y sella el enunciado, con la clase y el modo', () => {
    const entrada = apertura(propuesta, objetivo);
    expect(entrada).toMatchObject({ sequence: 1, kind: 'apertura', prevHash: GENESIS_HASH, choice: 'edicto:secreto' });
    expect(entrada.contentHash).toBe(computeProposalContentHash({ ...propuesta, ...objetivo }));
    expect(huellaDelEnunciado({ ...propuesta, title: 'Otro' }, objetivo)).not.toBe(entrada.contentHash);
  });

  it('cada eslabón se encadena con el anterior, y la cadena entera verifica y cuenta', () => {
    const cadena: LedgerEntryDto[] = [apertura(propuesta, objetivo)];
    const sigue = (encadenar: (cola: { sequence: number; hash: string }) => LedgerEntryDto) =>
      cadena.push(encadenar(cadena[cadena.length - 1]));
    const urna = (choice: 'si' | 'no', isRevote = false) => ({ proposalId: 'p1', choice, isRevote, urnaTokenHash: 'h' });

    sigue(entradaDeVoto(urna('si'), new Date()));
    sigue(entradaDeVoto(urna('no'), new Date()));
    sigue(entradaDeAnulacion('p1', cadena[2].id));
    sigue(entradaDeVoto(urna('si', true), new Date()));
    sigue(entradaDeCierre('p1', { reason: 'plazo', approved: true }));

    expect(cadena.map((e) => e.sequence)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(cadena[5]).toMatchObject({ kind: 'cierre', choice: 'aprobada', closeReason: 'plazo', prevHash: cadena[4].hash });
    expect(verifyChain(cadena)).toEqual({ ok: true });
    expect(computeTally(cadena)).toEqual({ si: 2, no: 0, total: 2, anulacionesSinRevoto: 0 });

    cadena[1] = { ...cadena[1], choice: 'no' };
    expect(verifyChain(cadena)).toMatchObject({ ok: false, brokenAtSequence: 2 });
  });

  it('la participación se apunta sin la hora, para que no se pueda emparejar con la urna', () => {
    expect(diaDeParticipacion(new Date('2026-03-04T18:25:00Z')).toISOString()).toBe('2026-03-04T00:00:00.000Z');
  });
});

describe('las reglas de La Plaza (models/web/plaza)', () => {
  const tras = (dias: number) => new Date(propuesta.createdAt.getTime() + dias * DIA);

  it('vía rápida con 15 a favor, 1 en contra como mucho y 3 días; si no, al plazo, más síes que noes', () => {
    expect(plazoDe(propuesta.createdAt)).toEqual(propuesta.deadlineAt);
    expect(cierreQueToca(propuesta, { si: 15, no: 1 }, tras(3))).toEqual({ reason: 'via_rapida', approved: true });
    expect(cierreQueToca(propuesta, { si: 15, no: 1 }, tras(2.9))).toBeNull();
    expect(cierreQueToca({ ...propuesta, fastTrackBlocked: true }, { si: 15, no: 1 }, tras(3))).toBeNull();
    expect(cierreQueToca(propuesta, { si: 2, no: 2 }, tras(14))).toEqual({ reason: 'plazo', approved: false });
    expect(cierreQueToca(propuesta, { si: 3, no: 2 }, tras(14))).toEqual({ reason: 'plazo', approved: true });
    expect(bloqueaViaRapida(propuesta, { si: 0, no: 2 })).toBe(true);
    expect(bloqueaViaRapida({ ...propuesta, fastTrackBlocked: true }, { si: 0, no: 2 })).toBe(false);
  });

  it('un acuerdo no toca el Códice y un edicto sí; la propuesta nueva abre con su plazo', () => {
    const datos = { authorId: 'u1', title: ' T ', description: ' D ', kind: 'edicto' as const, mode: 'normal' as const, target: objetivo };
    expect(() => comprobarConvocatoria(datos)).not.toThrow();
    expect(() => comprobarConvocatoria({ ...datos, kind: 'acuerdo' })).toThrow('Un acuerdo puntual no modifica el Códice');
    expect(() => comprobarConvocatoria({ ...datos, target: undefined })).toThrow('Un edicto tiene que crear');
    expect(() => comprobarConvocatoria({ ...datos, target: { targetAction: 'crear', proposedBody: 'x' } })).toThrow('en qué sección');
    expect(nuevaPropuesta(datos, 'id', propuesta.createdAt)).toMatchObject({
      id: 'id', title: 'T', description: 'D', status: 'abierta', deadlineAt: propuesta.deadlineAt, fastTrackBlocked: false,
    });
  });

  it('comprobar un sello en secreto y abierta anula el voto; cerrada o ya anulado, solo informa', () => {
    const voto = { entry: { ...apertura(propuesta, objetivo), id: 'v1', kind: 'voto' as const, choice: 'si' as const }, annulled: false };
    expect(comprobacionDeSello(propuesta, voto)).toMatchObject({ anular: 'v1', recibo: { found: true, annulled: true, canRevote: true } });
    expect(comprobacionDeSello({ ...propuesta, status: 'aprobada' }, voto)).toMatchObject({ anular: null, recibo: { annulled: false } });
    expect(comprobacionDeSello({ ...propuesta, mode: 'normal' }, voto).anular).toBeNull();
    expect(comprobacionDeSello(propuesta, { ...voto, annulled: true })).toMatchObject({ anular: null, recibo: { annulled: true, canRevote: true } });
    expect(comprobacionDeSello(propuesta, undefined)).toEqual({ anular: null, recibo: { found: false, annulled: false, canRevote: false } });
  });

  it('la verificación detecta un enunciado cambiado, un resultado que no dan los votos y votos que no cuadran', () => {
    const inicio = apertura(propuesta, objetivo);
    expect(problemaDelEnunciado([inicio], propuesta, objetivo)).toBeUndefined();
    expect(problemaDelEnunciado([inicio], { ...propuesta, title: 'Otro' }, objetivo)).toMatch('ha cambiado');

    const cierre = { ...entradaDeCierre('p1', { reason: 'plazo', approved: true })(inicio), createdAt: tras(14) };
    const cerrada = { ...propuesta, status: 'aprobada' as const, finalHash: cierre.hash, closeReason: 'plazo' as const };
    expect(problemaDelResultado(cerrada, [inicio, cierre], { si: 3, no: 1 })).toBeUndefined();
    expect(problemaDelResultado(cerrada, [inicio, cierre], { si: 1, no: 1 })).toMatch('no es el que dan los votos');
    expect(problemaDelResultado({ ...cerrada, deadlineAt: tras(10) }, [inicio, cierre], { si: 3, no: 1 })).toMatch('El plazo');

    expect(problemaDelCuadre({ total: 4, anulacionesSinRevoto: 1 }, 5)).toBeUndefined();
    expect(problemaDelCuadre({ total: 5, anulacionesSinRevoto: 1 }, 5)).toMatch('5 votos vigentes frente a 4 esperados');
  });
});

describe('las versiones del Códice (models/web/codice/versiones)', () => {
  it('la primera parte de la huella génesis, la siguiente de la anterior, y la cadena verifica', () => {
    const datos = { id: 'v', ruleId: 'r1', body: 'Uno', bullets: [], origin: 'fundacional' as const, createdAt: new Date('2026-01-01T00:00:00Z') };
    const v1 = versionSiguiente(undefined, datos);
    const v2 = versionSiguiente({ version: v1.version, hash: v1.hash! }, { ...datos, body: 'Dos', origin: 'votacion' });
    expect([v1.version, v1.prevHash, v2.version, v2.prevHash]).toEqual([1, GENESIS_HASH, 2, v1.hash]);
    const sellada = (v: typeof v1) => ({ ...v, createdAt: v.createdAt.toISOString(), prevHash: v.prevHash!, hash: v.hash! });
    expect(verifyVersionChain([sellada(v1), sellada(v2)])).toEqual({ ok: true });
    expect(verifyVersionChain([sellada(v1), { ...sellada(v2), body: 'Otro' }])).toMatchObject({ ok: false, brokenAtVersion: 2 });
  });

  it('la siguiente referencia de una sección es la mayor más uno', () => {
    expect(siguienteReferencia(1, ['1.2', '1.10', '1.3'])).toBe('1.11');
    expect(siguienteReferencia(4, [])).toBe('4.1');
    expect(posicionDeReferencia('1.11')).toBe(11);
  });

  it('la vigente es la que marca la norma; las condiciones cuentan en orden', () => {
    expect(versionVigente({ currentVersionId: 'b', versions: [{ id: 'a' }, { id: 'b' }] })).toEqual({ id: 'b' });
    expect(mismasCondiciones(undefined, [])).toBe(true);
    expect(mismasCondiciones(['a', 'b'], ['b', 'a'])).toBe(false);
  });
});

describe('aplicar y verificar el Códice (models/web/codice)', () => {
  const aprobada = { ...propuesta, status: 'aprobada' as const, finalHash: 'f' };
  const norma = { id: 'r1', sectionId: 's1', reference: '1.1', kind: 'edicto' as const, position: 1, createdAt: new Date() };

  it('solo se aplica lo aprobado que cambia el Códice y aún no se ha aplicado; cada acción pide lo suyo', () => {
    expect(motivoParaNoAplicar(aprobada, {})).toBe('Esta votación no modifica el Códice.');
    expect(motivoParaNoAplicar(aprobada, { ...objetivo, appliedAt: new Date() })).toBe('Ya se había aplicado.');
    expect(motivoParaNoAplicar(propuesta, objetivo)).toBe('La propuesta no fue aprobada.');
    expect(motivoParaNoAplicar(aprobada, objetivo)).toBeNull();

    expect(problemaAlCrear({ targetAction: 'crear', proposedBody: 'x' }, undefined)).toBe('Falta la sección de la norma.');
    expect(problemaAlCrear({ targetAction: 'crear', proposedBody: 'x', proposedSectionId: 's9' }, undefined)).toBe('La sección no existe.');
    expect(problemaAlModificar(objetivo, { ...norma, repealedAt: new Date() })).toBe('La norma está derogada.');
    expect(problemaAlModificar(objetivo, norma)).toBeNull();

    const derogar = { targetAction: 'derogar' as const, targetRuleId: 'r1' };
    expect(derogacion(derogar, norma, 'p1')).toBe('derogar');
    expect(derogacion(derogar, { ...norma, repealedAt: new Date(), repealedByProposalId: 'p1' }, 'p1')).toBe('hecha');
    expect(derogacion(derogar, { ...norma, repealedAt: new Date(), repealedByProposalId: 'p2' }, 'p1')).toEqual({ problema: 'La norma ya estaba derogada por otra votación.' });
  });

  it('las fundacionales se anclan al Códice original y las votadas a su votación', () => {
    const semilla = [{ number: 1, title: 'T', position: 1, articles: [{ reference: '1.1', body: 'Uno', position: 1 }] }];
    const fundacionales = textosFundacionales(semilla);
    expect(normaFundacional(semilla[0].articles[0], 's1')).toMatchObject({ kind: 'edicto', origin: 'fundacional', bullets: [] });

    const v = (version: number, extra: object) => ({ id: 'v' + version, ruleId: 'r1', version, body: 'Uno', bullets: [], createdAt: new Date(), ...extra });
    const conVersiones = (...versions: ReturnType<typeof v>[]): RuleWithHistoryDto => ({
      ...norma, sectionNumber: 1, sectionTitle: 'T', currentVersionId: versions[0].id, versions: versions as unknown as RuleWithHistoryDto['versions'],
    });
    const base = { repetida: false, fundacionales, respaldos: new Map() };

    expect(problemaDeAnclas(conVersiones(v(1, { origin: 'fundacional' })), base)).toBeUndefined();
    expect(problemaDeAnclas(conVersiones(v(1, { origin: 'fundacional', body: 'Otro' })), base)?.text).toMatch('no coincide');

    const votada = conVersiones(v(2, { origin: 'votacion', proposalId: 'p1', body: 'Texto', bullets: ['a', 'b'], proposalFinalHash: 'f' }), v(1, { origin: 'fundacional' }));
    const respaldo = { propuesta: aprobada, objetivo, verificacion: { ok: true, proposalId: 'p1', entriesChecked: 3 } };
    expect(votacionesQueRespaldan(votada)).toEqual(['p1']);
    expect(problemaDeAnclas(votada, { ...base, respaldos: new Map([['p1', respaldo]]) })).toBeUndefined();
    expect(problemaDeAnclas(votada, { ...base, respaldos: new Map([['p1', { ...respaldo, objetivo: { ...objetivo, proposedBody: 'Otro' } }]]) })?.text)
      .toBe('Versión 2: el texto en vigor no es el que se votó.');
    expect(problemaDeAnclas(votada, base)?.text).toBe('Versión 2: la votación que lo aprobó ya no existe.');

    const respaldadas = new Set(['p1']);
    expect(anotarRespaldos(respaldadas, ['p2'])).toBe(false);
    expect(anotarRespaldos(respaldadas, ['p1'])).toBe(true);
  });
});

/** De punta a punta, sobre una SQLite nueva: las huellas que se guardan son las que luego verifican. */
describe('La Plaza y el Códice, sobre la base de datos', () => {
  const archivo = path.join(os.tmpdir(), `plaza-${process.pid}-${Date.now()}.sqlite`);
  const bd = new SqliteConexionBD(archivo, migrar);
  const plazaRepo = new PlazaRepository(bd);
  const codice = new CodiceService(new CodiceRepository(bd), plazaRepo);
  const anuncios: unknown[] = [];
  const plaza = new PlazaService(plazaRepo, codice, async (r) => void anuncios.push(r));

  beforeAll(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    for (const id of ['u1', 'u2', 'u3']) {
      await bd.ejecutar('INSERT INTO users (id, username, email, passwordHash) VALUES (?, ?, ?, ?)', [id, id, `${id}@x`, 'x']);
    }
    await codice.cargarFundacional();
  });
  afterAll(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    try { fs.rmSync(archivo); } catch { /* Windows puede tenerlo abierto: es un temporal */ }
  });

  it('se convoca, se vota, se anula y se revota, se cierra por plazo y el Códice cambia; todo verifica', async () => {
    const [seccion] = await codice.getCodice();
    const norma = seccion.rules[0];
    expect(await codice.verifyCodice()).toEqual([]);
    expect(await codice.getCodice()).toHaveLength((await codice.listSections()).length);

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-02-01T12:00:00Z'));
    const { id } = await plaza.createProposal({
      authorId: 'u1', title: 'Cambiar la norma', description: 'Porque sí', kind: 'edicto', mode: 'secreto',
      target: { targetAction: 'modificar', targetRuleId: norma.id, proposedBody: 'Texto nuevo', proposedBullets: ['uno', 'dos'] },
    });

    const sellos = { u1: generateSeal(), u2: generateSeal(), u3: generateSeal() };
    await plaza.castVote(id, 'u1', 'si', sellos.u1);
    await plaza.castVote(id, 'u2', 'no', sellos.u2);
    await plaza.castVote(id, 'u3', 'si', sellos.u3);
    await expect(plaza.castVote(id, 'u1', 'no', generateSeal())).rejects.toThrow('Ya has votado en esta propuesta.');

    // En modo secreto, comprobar el sello anula el voto; con el token de censo se recupera el turno
    const tokens = deriveTokens(sellos.u2);
    expect(await plaza.checkReceipt(id, tokens.urna)).toMatchObject({ found: true, choice: 'no', annulled: true, canRevote: true });
    expect(await plaza.releaseTurn(id, tokens.censo)).toBe(true);
    await plaza.castVote(id, 'u2', 'si', generateSeal());

    expect(await plaza.getTally(id)).toEqual({ si: 3, no: 0, total: 3, anulacionesSinRevoto: 0, participantes: 3 });
    expect(await plaza.verifyProposal(id)).toMatchObject({ ok: true, entriesChecked: 6 });

    vi.setSystemTime(new Date('2026-02-16T12:00:00Z'));
    expect(await plaza.evaluateThresholds(id)).toBe(true);
    expect(await plaza.verifyProposal(id)).toMatchObject({ ok: true, entriesChecked: 7 });
    const registro = await plaza.getPublicRecord(id);
    expect(registro.propuesta).toMatchObject({ estado: 'aprobada', motivoCierre: 'plazo', huellaFinal: registro.registro[6].huella });
    expect(registro.votantes).toEqual(['u1', 'u2', 'u3']);

    const historial = await codice.getRuleHistory(norma.id);
    expect(historial!.versions[0]).toMatchObject({ version: 2, body: 'Texto nuevo', bullets: ['uno', 'dos'], origin: 'votacion', proposalId: id });
    expect(historial!.currentVersionId).toBe(historial!.versions[0].id);
    expect(await codice.verifyCodice()).toEqual([]);
    await vi.waitFor(() => expect(anuncios).toHaveLength(1));

    // Si alguien toca el texto en vigor por debajo, se nota
    await bd.ejecutar('UPDATE codice_versions SET body = ? WHERE proposalId = ?', ['Otro texto', id]);
    expect(await codice.verifyCodice()).toEqual(expect.arrayContaining([expect.objectContaining({ ruleId: norma.id, brokenAtVersion: 2 })]));
  }, 30_000);
});
