import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { lineLeadRates, percentage } from '../../../shared/match-stats';
import { performanceClass } from '../../../shared/performance-color';

@Component({
  selector: 'app-stats-zone',
  templateUrl: './stats-zone.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsZoneComponent {
  private readonly gameService = inject(GameService);
  private readonly rosterService = inject(RosterService);

  protected barColor(percent: number): string {
    return performanceClass(percent);
  }

  protected readonly jamCount = computed(() => this.gameService.jams().length);
  protected readonly totalPoints = this.gameService.totalPoints;
  protected readonly totalPenalties = this.gameService.totalPenalties;

  protected readonly leadPercentage = computed(() =>
    percentage(this.gameService.leadCount(), this.jamCount()),
  );

  protected readonly lineLeadRates = computed(() =>
    lineLeadRates(this.gameService.jams(), this.rosterService.lines()),
  );
}
