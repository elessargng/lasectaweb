import { ConRespaldo } from '../../models/narradorVirtual/estrategias/ConRespaldo';
import type { EstrategiaNarrador } from '../../models/narradorVirtual/estrategias/EstrategiaNarrador';
import { Jarvis } from '../../models/narradorVirtual/estrategias/Jarvis';
import { TontoYTu } from '../../models/narradorVirtual/estrategias/TontoYTu';
import { FRASES } from '../../models/narradorVirtual/frases';
import { NARRADORES_VIRTUALES, type IdNarradorVirtual } from '../../models/narradorVirtual/narradores';
import type { NarradorVirtualGuardado } from '../../models/narradorVirtual/NarradorVirtualGuardado';
import type { ModeloNarrador } from '../../models/narradorVirtual/puertos';
import type { EtapaEnCurso } from './EtapaEnCurso';
import type { PiezasMotor } from './piezasNarradorVirtual';

/**
 * Con qué estrategia decide cada narrador virtual: «Tonto y tú», al azar; Jarvis,
 * con el modelo de IA de quien lo añade y «Tonto y tú» de respaldo. Si Jarvis deja
 * de responder del todo, se va y sigue «Tonto y tú».
 */
export class EstrategiasNarrador {
  constructor(
    private readonly piezas: PiezasMotor,
    private readonly enCurso: EtapaEnCurso,
  ) {}

  /** La de ese narrador virtual para quien lo añade (Jarvis, con su modelo comprobado ahora); o el error. */
  async para(narrador: IdNarradorVirtual, creador: string): Promise<EstrategiaNarrador | string> {
    if (narrador !== 'jarvis') return new TontoYTu(this.piezas.azar);
    if (!this.piezas.modelos) return 'Jarvis no está disponible en este servidor.';
    const modelo = await this.piezas.modelos.modeloDe(creador);
    return typeof modelo === 'string' ? modelo : this.conRespaldo(modelo);
  }

  /** Al retomarlo tras un reinicio: Jarvis, con el modelo de la cuenta de quien lo añadió; si no puede, «Tonto y tú». */
  async retomada({ id, creador }: NarradorVirtualGuardado): Promise<{ id: IdNarradorVirtual; estrategia: EstrategiaNarrador }> {
    const { modelos, azar } = this.piezas;
    const modelo = id === 'jarvis' && creador && modelos?.modeloDeCuenta ? await modelos.modeloDeCuenta(creador) : null;
    return modelo && typeof modelo !== 'string' ? { id, estrategia: this.conRespaldo(modelo) } : { id: 'tontoYTu', estrategia: new TontoYTu(azar) };
  }

  /** Jarvis con ese modelo y «Tonto y tú» de respaldo. */
  private conRespaldo(modelo: ModeloNarrador): EstrategiaNarrador {
    const respaldo = new TontoYTu(this.piezas.azar);
    return new ConRespaldo({ principal: new Jarvis(modelo), respaldo, temporizador: this.piezas.temporizador, alRendirse: () => this.jarvisSeVa(respaldo) });
  }

  /** Jarvis no consigue hablar con su modelo: lo dice y sigue la partida «Tonto y tú». */
  private jarvisSeVa(tonto: EstrategiaNarrador): void {
    const { narrador } = this.piezas.juego;
    if (!narrador.actual()) return;
    this.enCurso.preparar(tonto);
    const tontoYTu = NARRADORES_VIRTUALES.find((n) => n.id === 'tontoYTu')!;
    narrador.relevar('tontoYTu', tontoYTu.nombre, tontoYTu.avatar);
    this.enCurso.contexto().decir(FRASES.jarvisSeVa());
    this.piezas.difundir();
  }
}
