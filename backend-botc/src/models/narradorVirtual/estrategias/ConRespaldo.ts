import type { FotoPartida } from '../contexto/FotoPartida';
import type { Temporizador } from '../puertos';
import type { Decision, EstrategiaNarrador, MotivoDecision, PreguntaSiONo } from './EstrategiaNarrador';

/** Lo que espera antes de volver a preguntar a la principal cuando falla (ms). */
export const ESPERA_REINTENTO_MS = 10_000;
/** Las decisiones seguidas del respaldo con las que la principal se rinde. */
export const FALLOS_PARA_RENDIRSE = 5;

/** Con qué se monta: las dos estrategias, el reloj de los reintentos, qué hacer al rendirse y dónde se apunta cada fallo (por defecto, el log del servidor). */
export interface PiezasConRespaldo {
  principal: EstrategiaNarrador;
  respaldo: EstrategiaNarrador;
  temporizador: Temporizador;
  alRendirse: () => void;
  apuntar?: (texto: string) => void;
}

type Decidir<T> = (e: EstrategiaNarrador) => Promise<T>;

/**
 * Una estrategia con otra de respaldo (Jarvis con «Tonto y tú»): si la principal
 * falla, espera un rato y vuelve a intentarlo; si falla otra vez, decide la de
 * respaldo y se apunta. Con unas cuantas decisiones seguidas del respaldo, se da
 * por perdida (`alRendirse`) y desde entonces decide siempre el respaldo.
 */
export class ConRespaldo implements EstrategiaNarrador {
  private seguidas = 0;
  private rendida = false;

  constructor(private readonly piezas: PiezasConRespaldo) {}

  elegir<T>(decision: Decision<T>, foto: FotoPartida): Promise<T> {
    return this.intentar(
      decision.motivo,
      (e) => e.elegir(decision, foto),
      (valor) => {
        const opcion = decision.opciones.find((o) => o.valor === valor);
        return opcion ? `${opcion.clave} (${opcion.descripcion})` : JSON.stringify(valor);
      },
    );
  }

  siONo(pregunta: PreguntaSiONo, foto: FotoPartida): Promise<boolean> {
    return this.intentar(
      pregunta.motivo,
      (e) => e.siONo(pregunta, foto),
      (si) => (si ? `sí (${pregunta.si})` : `no (${pregunta.no})`),
    );
  }

  /** `describir`: lo que ha elegido, en palabras (para apuntar lo que decide el respaldo). */
  private async intentar<T>(motivo: MotivoDecision, decidir: Decidir<T>, describir: (valor: T) => string): Promise<T> {
    if (!this.rendida) {
      const decidido = await this.deLaPrincipal(motivo, decidir);
      if (decidido) return decidido.valor;
      this.otraDelRespaldo();
    }
    return this.delRespaldo(motivo, decidir, describir);
  }

  /** Lo que decide la principal, con un reintento tras esperar; null si falla las dos veces (o se rinde mientras espera). */
  private async deLaPrincipal<T>(motivo: MotivoDecision, decidir: Decidir<T>): Promise<{ valor: T } | null> {
    const primera = await this.probar(decidir);
    if ('valor' in primera) return primera;
    this.apuntar(`[JARVIS] Falla al decidir «${motivo}» (${primera.fallo}); se reintenta en ${ESPERA_REINTENTO_MS / 1000} s.`);
    await new Promise<void>((seguir) => this.piezas.temporizador.programar(ESPERA_REINTENTO_MS, seguir));
    if (this.rendida) return null;
    const segunda = await this.probar(decidir);
    if ('fallo' in segunda) this.apuntar(`[JARVIS] Vuelve a fallar al decidir «${motivo}» (${segunda.fallo}): decide «Tonto y tú».`);
    return 'valor' in segunda ? segunda : null;
  }

  private async probar<T>(decidir: Decidir<T>): Promise<{ valor: T } | { fallo: string }> {
    try {
      const valor = await decidir(this.piezas.principal);
      this.seguidas = 0;
      return { valor };
    } catch (e) {
      return { fallo: e instanceof Error ? e.message : String(e) };
    }
  }

  /** Otra decisión seguida del respaldo: con unas cuantas, la principal se rinde. */
  private otraDelRespaldo(): void {
    this.seguidas++;
    if (this.seguidas < FALLOS_PARA_RENDIRSE || this.rendida) return;
    this.rendida = true;
    this.apuntar(`[JARVIS] ${FALLOS_PARA_RENDIRSE} decisiones seguidas de «Tonto y tú»: Jarvis se va.`);
    this.piezas.alRendirse();
  }

  /** Decide el respaldo, y se apunta qué (lo que finalmente se elige en lugar de Jarvis). */
  private async delRespaldo<T>(motivo: MotivoDecision, decidir: Decidir<T>, describir: (valor: T) => string): Promise<T> {
    const valor = await decidir(this.piezas.respaldo);
    this.apuntar(`[JARVIS] «Tonto y tú» elige «${motivo}» en su lugar: ${describir(valor)}.`);
    return valor;
  }

  private apuntar(texto: string): void {
    (this.piezas.apuntar ?? ((t: string) => console.warn(t)))(texto);
  }
}
