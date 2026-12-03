import type { RuleKind } from '../../../models/web/codice/codice';
import type { NuevaVersionCodiceDto } from './NuevaVersionCodiceDto';

/** Una norma por crear, con el texto de su primera versión. */
export interface NuevaNormaDto extends Omit<NuevaVersionCodiceDto, 'ruleId'> {
  sectionId: string;
  reference: string;
  kind: RuleKind;
  position: number;
}
