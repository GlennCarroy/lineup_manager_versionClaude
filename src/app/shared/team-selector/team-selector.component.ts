import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';

import { TeamSelectionService } from '../../services/team-selection.service';

// Valeur vide d'un <select> = aucune sélection
function toId(event: Event): number | null {
  const value = (event.target as HTMLSelectElement).value;
  return value === '' ? null : Number(value);
}

// Sélecteurs de league et d'équipe, pleine largeur ; l'état est partagé via TeamSelectionService
@Component({
  selector: 'app-team-selector',
  templateUrl: './team-selector.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-3' },
})
export class TeamSelectorComponent {
  protected readonly selection = inject(TeamSelectionService);

  // Émis quand une équipe est choisie (pas quand la sélection est effacée)
  readonly teamChosen = output<void>();

  protected onLeagueChange(event: Event): void {
    void this.selection.selectLeague(toId(event));
  }

  protected onTeamChange(event: Event): void {
    const teamId = toId(event);
    this.selection.selectTeam(teamId);
    if (teamId !== null) {
      this.teamChosen.emit();
    }
  }
}
