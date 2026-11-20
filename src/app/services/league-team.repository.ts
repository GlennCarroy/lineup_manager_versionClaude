import { inject, Injectable } from '@angular/core';

import { SupabaseService } from '../core/supabase.service';
import { LeagueType, TeamType } from '../models/team.model';

// La colonne du nom s'appelle "Name" (majuscule) en base ; "name" est toléré au cas où elle serait renommée
type NamedRow = { id: number; Name?: string | null; name?: string | null };
type LeagueRow = NamedRow & { ShortCode?: string | null };
type TeamRow = NamedRow & { league_id: number };

function nameOf(row: NamedRow): string | null {
  return row.Name ?? row.name ?? null;
}

// Lecture seule : l'application ne crée ni league ni équipe
@Injectable({ providedIn: 'root' })
export class LeagueTeamRepository {
  private readonly supabase = inject(SupabaseService);

  async listLeagues(): Promise<LeagueType[]> {
    const { data, error } = await this.supabase.client.from('League').select('*').order('id');
    if (error) {
      throw new Error(error.message);
    }
    return (data as LeagueRow[]).map((row) => ({
      id: row.id,
      name: nameOf(row) ?? `League ${row.id}`,
      shortCode: row.ShortCode?.trim() || null,
    }));
  }

  async listTeams(leagueId: number): Promise<TeamType[]> {
    const { data, error } = await this.supabase.client
      .from('Team')
      .select('*')
      .eq('league_id', leagueId)
      .order('id');
    if (error) {
      throw new Error(error.message);
    }
    return (data as TeamRow[]).map((row) => ({
      id: row.id,
      name: nameOf(row) ?? `Équipe ${row.id}`,
      leagueId: row.league_id,
    }));
  }
}
