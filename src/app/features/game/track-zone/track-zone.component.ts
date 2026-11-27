import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { JamType, TrackPassage } from '../../../models/jam.model';
import { GameService } from '../../../services/game.service';
import { RosterService } from '../../../services/roster.service';
import { TrackCounts, TrackFieldComponent, TrackHeat, TrackLabels } from './track-field/track-field.component';

const JAMMER_LABELS: TrackLabels = { win: 'Points !', loss: 'Kicked out' };
// Bouton orange : la ligne de blockers du jam a perdu la jammeuse adverse
const BLOCKER_LABEL = 'Def. lost';

// Choix du select : une jammeuse ou une ligne, valeur encodée « jammer:<playerId> » ou « line:<nom> »
type TrackOption = { value: string; kind: 'jammer' | 'line'; id: string; label: string };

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

// Un seul track : la jammeuse en couleurs (vert / jaune → rouge), la ligne de blockers en pastille orange.
// Par défaut (page Game) il suit le dernier jam et enregistre les clics ; avec `selectable` (page Statistics) il est
// en lecture seule et affiche, au choix, une jammeuse ou une ligne du match en cours.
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

  // Avec un select : lecture seule, alimenté par le choix de l'utilisateur plutôt que par le dernier jam
  readonly selectable = input(false, { transform: booleanAttribute });

  protected readonly jammerLabels = JAMMER_LABELS;

  // Dernier jam ajouté : c'est lui qui reçoit les passages
  protected readonly activeJam = computed<JamType | null>(() =>
    this.gameService
      .jams()
      .reduce<JamType | null>((last, jam) => (last === null || jam.jamNumber > last.jamNumber ? jam : last), null),
  );

  // Jammeuses et lignes ayant joué dans le match, déduites des jams
  protected readonly options = computed<TrackOption[]>(() => {
    const jams = this.gameService.jams();
    const players = this.rosterService.players();

    const jammers = [...new Set(jams.map((jam) => jam.jammer))].map((id): TrackOption => {
      const player = players.find((candidate) => candidate.playerId === id);
      return { value: `jammer:${id}`, kind: 'jammer', id, label: player ? `${player.playerId} · ${player.derbyName}` : id };
    });
    const lines = [...new Set(jams.map((jam) => jam.lineName))].map(
      (name): TrackOption => ({ value: `line:${name}`, kind: 'line', id: name, label: name }),
    );
    return [...jammers, ...lines];
  });

  protected readonly jammerOptions = computed(() => this.options().filter((option) => option.kind === 'jammer'));
  protected readonly lineOptions = computed(() => this.options().filter((option) => option.kind === 'line'));

  private readonly chosenValue = signal<string | null>(null);

  // Choix en cours ; retombe sur le premier si la valeur n'existe plus (par exemple après une réinitialisation)
  protected readonly selection = computed<TrackOption | null>(() => {
    const options = this.options();
    return options.find((option) => option.value === this.chosenValue()) ?? options[0] ?? null;
  });

  // Jammeuse et ligne dont on affiche les passages : le dernier jam, ou le choix du select
  private readonly jammerId = computed<string | null>(() => {
    if (this.selectable()) {
      const selection = this.selection();
      return selection?.kind === 'jammer' ? selection.id : null;
    }
    return this.activeJam()?.jammer ?? null;
  });

  private readonly lineName = computed<string | null>(() => {
    if (this.selectable()) {
      const selection = this.selection();
      return selection?.kind === 'line' ? selection.id : null;
    }
    return this.activeJam()?.lineName ?? null;
  });

  protected readonly enabled = computed(() => !this.selectable() && this.activeJam() !== null);

  // Texte au centre du track : le choix du select, ou la jammeuse du dernier jam (invitation à créer un jam sinon)
  protected readonly centerLabel = computed(() => {
    if (this.selectable()) {
      return this.selection()?.label ?? 'Aucun jam joué';
    }
    const jam = this.activeJam();
    if (jam === null) {
      return 'Ajoute un jam';
    }
    const jammer = this.rosterService.players().find((player) => player.playerId === jam.jammer);
    return jammer ? `${jammer.playerId} · ${jammer.derbyName}` : '—';
  });

  // Libellé du secteur orange et de la légende
  protected readonly blockerLabel = BLOCKER_LABEL;

  // Légende : le select n'affiche que ce qui concerne le choix (jammeuse ou ligne)
  protected readonly showJammerLegend = computed(() => !this.selectable() || this.selection()?.kind === 'jammer');
  protected readonly showBlockerLegend = computed(() => !this.selectable() || this.selection()?.kind === 'line');

  // Passages de la jammeuse : chaque nouvelle jammeuse remet son track à zéro
  protected readonly jammerHeat = computed<TrackHeat>(() => {
    const jammer = this.jammerId();
    if (jammer === null) {
      return {};
    }
    return heatOf(
      this.gameService
        .jams()
        .filter((jam) => jam.jammer === jammer)
        .flatMap((jam) => jam.passages),
    );
  });

  // Passages de la ligne : chaque nouvelle ligne repart de zéro
  protected readonly blockerCounts = computed<TrackCounts>(() => {
    const lineName = this.lineName();
    if (lineName === null) {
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

  protected choose(event: Event): void {
    this.chosenValue.set((event.target as HTMLSelectElement).value);
  }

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
