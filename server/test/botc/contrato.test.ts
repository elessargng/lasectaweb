import { describe, expect, it } from 'vitest';
import * as Chat from '../../src/models/botc/canalesChat';
import * as Despertar from '../../src/models/botc/partida/despertar';
import * as Recordatorio from '../../src/models/botc/partida/recordatorio';
import * as Partida from '../../src/models/botc/partida/tiposPartida';
import * as Pregunta from '../../src/models/botc/partida/preguntaPartida';
import * as Narradores from '../../src/models/botc/narradorVirtual/narradores';
import { CANAL_GENERAL, CANAL_VISITANTES, PREFIJO_PRIVADO, LARGO_MAXIMO_MENSAJE, canalPrivado } from '../../src/views/dto/botc/chat/MensajeChatDto';
import { ADJUNTOS_DESPERTAR } from '../../src/views/interfaces/botc/despertar/AdjuntoDespertar';
import { FICHAS_DESPERTAR, FICHAS_RESPUESTA_GUIADA } from '../../src/views/tipos/botc/despertar/FichaDespertar';
import { TARJETAS_DESPERTAR } from '../../src/views/tipos/botc/despertar/TarjetaDespertar';
import { SALA_NOTA_LARGO_MAX } from '../../src/views/dto/botc/sala/SalaDto';
import { RECORDATORIO_TEXTO, SALA_RECORDATORIO_TEXTO_MAX } from '../../src/views/interfaces/botc/Recordatorio';
import { SALA_SENALAMIENTO } from '../../src/views/dto/botc/partida/SenalamientoDto';
import { MAX_PREGUNTA_LIBRE } from '../../src/views/tipos/botc/preguntaPartida/PreguntaPartida';
import { TIPOS_PREGUNTABLES } from '../../src/views/tipos/botc/preguntaPartida/TipoPreguntable';
import { PREGUNTAS_PARTIDA } from '../../src/views/tipos/botc/preguntaPartida/TipoPreguntaPartida';
import { JUGADORES_NARRADOR_VIRTUAL } from '../../src/views/dto/botc/NarradorVirtualDto';
import { GUION_DE_LA_SALA } from '../../src/views/interfaces/botc/GuionNarrable';
import { NARRADORES_VIRTUALES } from '../../src/views/tipos/botc/narradorVirtual/IdNarradorVirtual';

/**
 * El contrato con el cliente (views/dto, interfaces y tipos) copia las constantes del dominio que
 * viajan: tienen que valer lo mismo. Los tipos los comprueba views/botc/contrato.ts.
 */
describe('el contrato con el cliente vale lo mismo que el dominio', () => {
  it('los canales del chat y su largo', () => {
    expect(CANAL_GENERAL).toBe(Chat.CANAL_GENERAL);
    expect(CANAL_VISITANTES).toBe(Chat.CANAL_VISITANTES);
    expect(PREFIJO_PRIVADO).toBe(Chat.PREFIJO_PRIVADO);
    expect(LARGO_MAXIMO_MENSAJE).toBe(Chat.LARGO_MAXIMO_MENSAJE);
    expect(canalPrivado('b', 'a')).toBe(Chat.canalPrivado('b', 'a'));
    expect(canalPrivado('a', 'b')).toBe(Chat.canalPrivado('b', 'a'));
  });

  it('las fichas y tarjetas de los despertares', () => {
    expect(FICHAS_DESPERTAR).toEqual(Despertar.FICHAS_DESPERTAR);
    expect(TARJETAS_DESPERTAR).toEqual(Despertar.TARJETAS_DESPERTAR);
    expect(FICHAS_RESPUESTA_GUIADA).toEqual(Despertar.FICHAS_RESPUESTA_GUIADA);
    expect(ADJUNTOS_DESPERTAR).toEqual(Despertar.ADJUNTOS_DESPERTAR);
  });

  it('los recordatorios y las notas del grimorio', () => {
    expect(RECORDATORIO_TEXTO).toBe(Recordatorio.RECORDATORIO_TEXTO);
    expect(SALA_RECORDATORIO_TEXTO_MAX).toBe(Recordatorio.SALA_RECORDATORIO_TEXTO_MAX);
    expect(SALA_NOTA_LARGO_MAX).toBe(Recordatorio.SALA_NOTA_LARGO_MAX);
  });

  it('los límites del señalamiento', () => {
    expect(SALA_SENALAMIENTO).toEqual(Partida.SALA_SENALAMIENTO);
  });

  it('la pregunta del Artista', () => {
    expect(MAX_PREGUNTA_LIBRE).toBe(Pregunta.MAX_PREGUNTA_LIBRE);
    expect(TIPOS_PREGUNTABLES).toEqual(Pregunta.TIPOS_PREGUNTABLES);
    expect(PREGUNTAS_PARTIDA).toEqual(Pregunta.PREGUNTAS_PARTIDA);
  });

  it('los narradores virtuales', () => {
    expect(NARRADORES_VIRTUALES).toEqual(Narradores.NARRADORES_VIRTUALES);
    expect(JUGADORES_NARRADOR_VIRTUAL).toEqual(Narradores.JUGADORES_NARRADOR_VIRTUAL);
    expect(GUION_DE_LA_SALA).toBe(Narradores.GUION_DE_LA_SALA);
  });
});
