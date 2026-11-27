import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { lineLeadRates } from '../../../shared/match-stats';
import { performanceClass, performanceTextClass } from '../../../shared/performance-color';

// Taux de lead de chaque ligne, en barres sur une rangée
@Component({
  selector: 'app-line-lead-card',
  templateUrl: './line-lead-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class LineLeadCardComponent {
  private readonly gameService = inject(GameService);
  private readonly rosterService = inject(RosterService);

  protected readonly barColor = performanceClass;
  protected readonly textColor = performanceTextClass;

  protected readonly lines = computed(() => lineLeadRates(this.gameService.jams(), this.rosterService.lines()));
}
