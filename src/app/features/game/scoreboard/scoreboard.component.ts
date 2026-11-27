import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GameService } from '../../../services/game.service';
import { percentage } from '../../../shared/match-stats';

// Tuiles du haut de la page Game : jams, points, pénalités, part des jams en lead
@Component({
  selector: 'app-scoreboard',
  templateUrl: './scoreboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class ScoreboardComponent {
  private readonly gameService = inject(GameService);

  protected readonly jamCount = computed(() => this.gameService.jams().length);
  protected readonly totalPoints = this.gameService.totalPoints;
  protected readonly totalPenalties = this.gameService.totalPenalties;
  protected readonly leadPercentage = computed(() => percentage(this.gameService.leadCount(), this.jamCount()));
}
