import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import { JamType } from '../../../models/jam.model';
import { MAX_PENALTIES } from '../../../models/penalty.model';
import { PlayerType } from '../../../models/player.model';
import { GameService } from '../../../services/game.service';

// État d'une joueuse selon ses pénalités sur le match : orange à 4, rouge à 6, bloquée à 7
type Tone = 'normal' | 'warm' | 'hot' | 'maxed';

type ToneClasses = { row: string; number: string; segment: string; count: string; plus: string };

const TONES: Record<Tone, ToneClasses> = {
  normal: {
    row: 'border-track-line',
    number: 'bg-track-line text-white',
    segment: 'bg-neon',
    count: 'text-neon',
    plus: 'bg-track-steel text-white',
  },
  warm: {
    row: 'border-warn',
    number: 'bg-warn text-track-night',
    segment: 'bg-warn',
    count: 'text-warn',
    plus: 'bg-warn text-track-night',
  },
  hot: {
    row: 'border-hot',
    number: 'bg-hot text-track-night',
    segment: 'bg-hot',
    count: 'text-hot',
    plus: 'bg-hot text-track-night',
  },
  maxed: {
    row: 'border-hot',
    number: 'bg-hot text-track-night',
    segment: 'bg-track-muted',
    count: 'text-track-muted',
    plus: 'bg-track-steel text-white',
  },
};

@Component({
  selector: 'app-penalty-drawer',
  templateUrl: './penalty-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class PenaltyDrawerComponent {
  private readonly gameService = inject(GameService);

  protected readonly maxPenalties = MAX_PENALTIES;
  protected readonly segments = Array.from({ length: MAX_PENALTIES }, (_, index) => index);

  // Null quand le drawer est fermé
  readonly jam = input.required<JamType | null>();
  readonly players = input.required<PlayerType[]>();

  readonly closed = output<void>();
  readonly penaltyAdded = output<string>();
  readonly penaltyRemoved = output<string>();

  protected countInJam(playerId: string): number {
    return this.jam()?.penalties.filter((id) => id === playerId).length ?? 0;
  }

  protected countInMatch(playerId: string): number {
    return this.gameService.penaltyCount(playerId);
  }

  protected tone(playerId: string): ToneClasses {
    const count = this.countInMatch(playerId);
    if (count >= MAX_PENALTIES) {
      return TONES.maxed;
    }
    if (count >= 6) {
      return TONES.hot;
    }
    if (count >= 4) {
      return TONES.warm;
    }
    return TONES.normal;
  }

  protected role(player: PlayerType): string {
    if (player.position === 'J') {
      return 'Jammeuse';
    }
    if (player.specialization === 'P') {
      return 'Pivot';
    }
    return player.specialization === 'O' ? 'Offense' : 'Blocker';
  }
}
