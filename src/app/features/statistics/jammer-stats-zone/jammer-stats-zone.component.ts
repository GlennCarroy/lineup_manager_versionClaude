import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { jammerStats } from '../../../shared/match-stats';
import { performanceClass } from '../../../shared/performance-color';

@Component({
  selector: 'app-jammer-stats-zone',
  templateUrl: './jammer-stats-zone.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JammerStatsZoneComponent {
  private readonly gameService = inject(GameService);
  private readonly rosterService = inject(RosterService);

  protected barColor(percent: number): string {
    return performanceClass(percent);
  }

  // Pour chaque jammer ayant joué : points marqués, part des points totaux, taux de lead
  protected readonly jammerStats = computed(() =>
    jammerStats(this.gameService.jams(), this.rosterService.players()),
  );
}
