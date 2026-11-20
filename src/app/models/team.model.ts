export type LeagueType = {
  id: number;
  name: string;
  shortCode: string | null; // Ex. « RDT »
};

export type TeamType = {
  id: number;
  name: string;
  leagueId: number;
};
