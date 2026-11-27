import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { MAX_PENALTIES } from '../../models/penalty.model';
import { PlayerType, Specialization } from '../../models/player.model';

// État d'une joueuse selon ses pénalités sur le match : orange à 4, rouge à 6, bloquée à 7
type ToneClasses = { row: string; number: string; segment: string; count: string; plus: string };

const NORMAL: ToneClasses = {
  row: 'border-track-line',
  number: 'bg-track-line text-white',
  segment: 'bg-neon',
  count: 'text-neon',
  plus: 'bg-track-steel text-white',
};
const WARM: ToneClasses = {
  row: 'border-warn',
  number: 'bg-warn text-track-night',
  segment: 'bg-warn',
  count: 'text-warn',
  plus: 'bg-warn text-track-night',
};
const HOT: ToneClasses = {
  row: 'border-hot',
  number: 'bg-hot text-track-night',
  segment: 'bg-hot',
  count: 'text-hot',
  plus: 'bg-hot text-track-night',
};
const MAXED: ToneClasses = {
  row: 'border-hot',
  number: 'bg-hot text-track-night',
  segment: 'bg-track-muted',
  count: 'text-track-muted',
  plus: 'bg-track-steel text-white',
};

const SPECIALIZATION_LABELS: Record<Specialization, string> = {
  P: 'Pivot',
  O: 'Offense',
};

// Ligne d'une joueuse avec ses pénalités du match (barre de 7 segments) et les boutons − / +.
// Utilisée dans le volet « Gérer » d'un jam et sur la page Statistiques.
@Component({
  selector: 'app-penalty-row',
  templateUrl: './penalty-row.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PenaltyRowComponent {
  readonly player = input.required<PlayerType>();
  // Pénalités de la joueuse sur l'ensemble du match
  readonly count = input.required<number>();
  // Le parent décide si − et + sont possibles (pénalité dans ce jam, jam joué…) ; 7 bloque toujours le +
  readonly canRemove = input(true);
  readonly canAdd = input(true);
  // Motif quand + est indisponible, lu par les lecteurs d'écran et au survol
  readonly addHint = input<string | null>(null);

  readonly added = output<void>();
  readonly removed = output<void>();

  protected readonly maxPenalties = MAX_PENALTIES;
  protected readonly segments = Array.from({ length: MAX_PENALTIES }, (_, index) => index);

  protected readonly isMaxed = computed(() => this.count() >= MAX_PENALTIES);
  protected readonly addDisabled = computed(() => this.isMaxed() || !this.canAdd());

  protected readonly tone = computed<ToneClasses>(() => {
    const count = this.count();
    if (count >= MAX_PENALTIES) {
      return MAXED;
    }
    if (count >= 6) {
      return HOT;
    }
    return count >= 4 ? WARM : NORMAL;
  });

  protected readonly specializationLabel = computed(() => {
    const specialization = this.player().specialization;
    return specialization ? SPECIALIZATION_LABELS[specialization] : null;
  });

  protected readonly positionLabel = computed(() => (this.player().position === 'J' ? 'Jammeuse' : 'Blocker'));
}
