import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SqliteConexionBD } from '../src/database/sqlite/SqliteConexionBD';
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
import { siguienteReferencia, versionSiguiente } from '../src/models/web/codice/versiones';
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
  });
});

/** De punta a punta, sobre una SQLite nueva: las huellas que se guardan son las que luego verifican. */
describe('La Plaza y el Códice, sobre la base de datos', () => {
  const archivo = path.join(os.tmpdir(), `plaza-${process.pid}-${Date.now()}.sqlite`);
  const bd = new SqliteConexionBD(archivo);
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
  });
});
