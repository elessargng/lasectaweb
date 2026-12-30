import type { ContextoEtapa } from '../etapas/Etapa';

/** La etapa se ha dejado (el narrador se ha ido, o ha cambiado de etapa): se deja de esperar. */
export class Cancelada extends Error {}

interface Espera {
  cumple: () => boolean;
  seguir: () => void;
}

/** Lo que la noche tiene a la espera (un rato, o a que la sala cumpla algo), y cómo se deja al salir de la etapa. */
export class EsperasDeNoche {
  private cancelada = false;
  private readonly cancelar: (() => void)[] = [];
  private esperas: Espera[] = [];

  /** La sala ha cambiado: siguen las esperas que ya se cumplen. */
  alCambiar(): void {
    const listas = this.esperas.filter((e) => e.cumple());
    this.esperas = this.esperas.filter((e) => !listas.includes(e));
    for (const e of listas) e.seguir();
  }

  /** Se sale de la etapa: nada de lo que espera sigue. */
  dejar(): void {
    this.cancelada = true;
    for (const c of this.cancelar.splice(0)) c();
    this.esperas = [];
  }

  seguirSiNoCancelada(): void {
    if (this.cancelada) throw new Cancelada();
  }

  async dormir(ctx: ContextoEtapa, ms: number): Promise<void> {
    await new Promise<void>((seguir) => this.cancelar.push(ctx.temporizador.programar(ms, seguir)));
    this.seguirSiNoCancelada();
  }

  /** Espera a que la sala cumpla algo (se mira cada vez que cambia), como mucho `ms`: devuelve si se ha cumplido (false: se ha acabado el tiempo). */
  async hastaComoMucho(ctx: ContextoEtapa, cumple: () => boolean, ms: number): Promise<boolean> {
    if (cumple()) return true;
    const cumplido = await new Promise<boolean>((seguir) => this.apuntar(ctx, { cumple, ms }, seguir));
    this.seguirSiNoCancelada();
    return cumplido;
  }

  private apuntar(ctx: ContextoEtapa, { cumple, ms }: { cumple: () => boolean; ms: number }, seguir: (cumplido: boolean) => void): void {
    const espera = { cumple, seguir: () => seguir(true) };
    this.esperas.push(espera);
    const vencer = () => {
      this.esperas = this.esperas.filter((e) => e !== espera);
      seguir(false);
    };
    this.cancelar.push(ctx.temporizador.programar(ms, vencer));
  }
}
