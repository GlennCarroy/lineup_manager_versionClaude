import { computed, inject, Injectable, signal } from '@angular/core';

import { LeagueType, TeamType } from '../models/team.model';
import { LeagueTeamRepository } from './league-team.repository';

const STORAGE_KEY = 'lineup-manager.selection';

type SavedSelection = { leagueId: number | null; teamId: number | null };

function readSaved(): SavedSelection {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<SavedSelection> | null;
    return {
      leagueId: typeof parsed?.leagueId === 'number' ? parsed.leagueId : null,
      teamId: typeof parsed?.teamId === 'number' ? parsed.teamId : null,
    };
  } catch {
    return { leagueId: null, teamId: null };
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Erreur de chargement des leagues et équipes';
}

// League et équipe choisies ; l'équipe choisie détermine les joueuses chargées par RosterService
@Injectable({ providedIn: 'root' })
export class TeamSelectionService {
  private readonly repository = inject(LeagueTeamRepository);

  readonly leagues = signal<LeagueType[]>([]);
  readonly teams = signal<TeamType[]>([]);
  readonly selectedLeagueId = signal<number | null>(null);
  readonly selectedTeamId = signal<number | null>(null);
  readonly error = signal<string | null>(null);

  readonly selectedTeam = computed(() => this.teams().find((team) => team.id === this.selectedTeamId()) ?? null);

  constructor() {
    void this.restore();
  }

  // Une nouvelle league efface l'équipe : on repart sans équipe sélectionnée
  async selectLeague(leagueId: number | null, restoredTeamId: number | null = null): Promise<void> {
    this.selectedLeagueId.set(leagueId);
    this.selectedTeamId.set(null);
    this.teams.set([]);

    if (leagueId !== null) {
      try {
        const teams = await this.repository.listTeams(leagueId);
        if (this.selectedLeagueId() !== leagueId) {
          return; // Une autre league a été choisie entre-temps
        }
        this.teams.set(teams);
        if (restoredTeamId !== null && teams.some((team) => team.id === restoredTeamId)) {
          this.selectedTeamId.set(restoredTeamId);
        }
        this.error.set(null);
      } catch (error) {
        this.error.set(messageOf(error));
      }
    }
    this.save();
  }

  selectTeam(teamId: number | null): void {
    this.selectedTeamId.set(teamId);
    this.save();
  }

  // Recharge les leagues, puis la league et l'équipe mémorisées si elles existent encore
  private async restore(): Promise<void> {
    const saved = readSaved();
    try {
      const leagues = await this.repository.listLeagues();
      this.leagues.set(leagues);
      this.error.set(null);
      if (saved.leagueId !== null && leagues.some((league) => league.id === saved.leagueId)) {
        await this.selectLeague(saved.leagueId, saved.teamId);
      }
    } catch (error) {
      this.error.set(messageOf(error));
    }
  }

  private save(): void {
    try {
      const selection: SavedSelection = { leagueId: this.selectedLeagueId(), teamId: this.selectedTeamId() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // Stockage indisponible : la sélection ne sera simplement pas mémorisée
    }
  }
}
