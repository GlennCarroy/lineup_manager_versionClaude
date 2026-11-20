import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { JamType, TrackPassage } from '../../../models/jam.model';
import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { TrackCounts, TrackFieldComponent, TrackHeat, TrackLabels } from './track-field/track-field.component';

const JAMMER_LABELS: TrackLabels = { win: 'Points !', loss: 'Kicked out' };
// Bouton orange : la ligne de blockers du jam a perdu la jammeuse adverse
const BLOCKER_LABEL = 'Def. lost';

// Nombre de passages par zone, à partir d'une liste de passages
function heatOf(passages: TrackPassage[]): TrackHeat {
  const heat: TrackHeat = {};
  for (const passage of passages) {
    const entry = heat[passage.zoneId] ?? { win: 0, loss: 0 };
    entry[passage.outcome] += 1;
    heat[passage.zoneId] = entry;
  }
  return heat;
}

// Un seul track : la jammeuse en couleurs (vert / jaune → rouge), la ligne de blockers en pastille orange
@Component({
  selector: 'app-track-zone',
  imports: [TrackFieldComponent],
  templateUrl: './track-zone.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Repère de la carte posée en absolu (voir le template) ; l'hôte prend la hauteur de la ligne de la grille
  host: { class: 'relative block' },
})
export class TrackZoneComponent {
  private readonly gameService = inject(GameService);
  private readonly rosterService = inject(RosterService);

  protected readonly jammerLabels = JAMMER_LABELS;

  // Dernier jam ajouté : c'est lui qui reçoit les passages
  protected readonly activeJam = computed<JamType | null>(() =>
    this.gameService
      .jams()
      .reduce<JamType | null>((last, jam) => (last === null || jam.jamNumber > last.jamNumber ? jam : last), null),
  );

  protected readonly enabled = computed(() => this.activeJam() !== null);

  // Texte au centre du track : la jammeuse du dernier jam, ou une invitation à créer un jam
  protected readonly centerLabel = computed(() => {
    const jam = this.activeJam();
    if (jam === null) {
      return 'Ajoute un jam';
    }
    const jammer = this.rosterService.players().find((player) => player.playerId === jam.jammer);
    return jammer ? `${jammer.playerId} · ${jammer.derbyName}` : '—';
  });

  // Libellé du secteur orange et de la légende
  protected readonly blockerLabel = BLOCKER_LABEL;

  // Passages de la jammeuse du dernier jam : chaque nouvelle jammeuse remet son track à zéro
  protected readonly jammerHeat = computed<TrackHeat>(() => {
    const jammer = this.activeJam()?.jammer;
    if (jammer === undefined) {
      return {};
    }
    return heatOf(
      this.gameService
        .jams()
        .filter((jam) => jam.jammer === jammer)
        .flatMap((jam) => jam.passages),
    );
  });

  // Passages de la ligne du dernier jam : chaque nouvelle ligne repart de zéro
  protected readonly blockerCounts = computed<TrackCounts>(() => {
    const lineName = this.activeJam()?.lineName;
    if (lineName === undefined) {
      return {};
    }
    const counts: TrackCounts = {};
    for (const passage of this.gameService
      .jams()
      .filter((jam) => jam.lineName === lineName)
      .flatMap((jam) => jam.blockerPassages)) {
      counts[passage.zoneId] = (counts[passage.zoneId] ?? 0) + 1;
    }
    return counts;
  });

  protected addJammerPassage(passage: { zoneId: string; outcome: TrackPassage['outcome'] }): void {
    const jam = this.activeJam();
    if (jam !== null) {
      this.gameService.addPassage(jam.jamNumber, passage);
    }
  }

  // Bouton orange : la ligne de blockers a perdu la jammeuse adverse dans cette zone
  protected addBlockerPassage({ zoneId }: { zoneId: string }): void {
    const jam = this.activeJam();
    if (jam !== null) {
      this.gameService.addBlockerPassage(jam.jamNumber, { zoneId, outcome: 'loss' });
    }
  }
}
