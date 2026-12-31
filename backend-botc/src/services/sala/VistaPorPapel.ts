import type { DespertarDto } from '../../dto/despertar/DespertarDto';
import { farolesVacios } from '../../models/partida/Faroles';
import type { Partida } from '../../models/partida/Partida';
import type { Participante } from '../../models/sala/Participantes';
import { grimorioEnviadoDto, habilidadNocheDto } from './dtosDeLaPartida';
import { conversacionDto, invitacionDto, siHay } from './dtosDeLaSala';
import type { LecturaSala, Mirada } from './lecturaSala';
import type { ContextoVista } from './VistaPartida';

/** Lo que cada uno ve según su papel: las conversaciones, la bolsa y lo de la noche. */
export class VistaPorPapel {
  constructor(
    private readonly partida: Partida,
    private readonly lectura: LecturaSala,
    private readonly contexto: ContextoVista,
  ) {}

  /**
   * Los jugadores no saben qué visitantes escuchan las conversaciones; de noche, ni
   * siquiera que las hay: solo ven aquella en la que están.
   */
  deHablar({ yo }: Mirada) {
    const todas = this.contexto.conversaciones;
    const deNoche = this.lectura.fase.momento === 'noche';
    const suyas = todas.filter((c) => !deNoche || c.miembros.includes(yo.id)).map((c) => ({ ...conversacionDto(c), oyentes: [] }));
    const conversaciones = yo.rol === 'jugador' ? suyas : todas.map(conversacionDto);
    return { conversaciones, invitaciones: this.contexto.invitacionesDe(yo.id).map(invitacionDto) };
  }

  /**
   * La bolsa y el reparto son solo para los narradores (son los personajes de la
   * partida). Los faroles del narrador también los ven los visitantes (no juegan).
   */
  deLaBolsa({ yo, narra, veGrimorio }: Mirada) {
    const { cuenta } = this.partida.bolsa;
    return {
      bolsa: narra ? this.lectura.bolsa : [],
      faroles: yo.rol === 'jugador' ? farolesVacios() : this.lectura.faroles,
      reparto: narra ? cuenta.estado(this.lectura.fase.momento === 'preparacion') : null,
      probables: veGrimorio ? cuenta.probables() : [],
    };
  }

  /** El orden de noche y el despertar guiado, solo para los narradores; a un jugador, el grimorio que le hayan enviado. */
  deLaNoche({ yo, narra, veGrimorio }: Mirada) {
    return {
      recordatoriosNoche: narra ? this.lectura.recordatoriosNoche : {},
      deshacer: narra ? (this.partida.historia.ultimo()?.uso ?? null) : null,
      habilidadesNoche: narra ? this.partida.guiado.habilidadesNoche().map(habilidadNocheDto) : [],
      nuevoImp: narra ? this.partida.guiado.nuevoImp() : null,
      despertares: this.despertaresDe(yo, veGrimorio),
      grimorioRecibido: yo.rol === 'jugador' ? siHay(this.partida.entregas.grimorioRecibidoPor(yo.id), grimorioEnviadoDto) : null,
    };
  }

  /**
   * Los despertares: los narradores y los visitantes que ven el grimorio, todos; un
   * jugador, solo el de su asiento (nadie más sabe a quién se despierta).
   */
  private despertaresDe(yo: Participante, veGrimorio: boolean): DespertarDto[] {
    if (veGrimorio) return this.lectura.despertares;
    if (yo.rol !== 'jugador') return [];
    const suyo = this.partida.despertares.asientoDespiertoDe(yo.id);
    return this.lectura.despertares.filter((d) => d.jugador === suyo);
  }
}
