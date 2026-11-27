import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { jammerStats } from '../../../shared/match-stats';
import { performanceClass, performanceTextClass } from '../../../shared/performance-color';

// Résumé de la page Statistiques pour chaque jammeuse : points, part des points, taux de lead
@Component({
  selector: 'app-jammer-summary-card',
  templateUrl: './jammer-summary-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class JammerSummaryCardComponent {
  private readonly gameService = inject(GameService);
  private readonly rosterService = inject(RosterService);

  protected readonly barColor = performanceClass;
  protected readonly textColor = performanceTextClass;

  protected readonly jammers = computed(() => jammerStats(this.gameService.jams(), this.rosterService.players()));
}
