import { JamType } from '../models/jam.model';
import { LineType } from '../models/line.model';
import { PlayerType } from '../models/player.model';

// Lignes absentes des statistiques de lead par ligne
const EXCLUDED_LINES = ['Fatline'];

export type LineLeadRate = { name: string; percentage: number };

export type JammerStat = {
  id: string;
  derbyName: string;
  name: string; // « numéro · nom »
  points: number;
  pointsShare: number; // part des points de l'équipe, en %
  leadRate: number; // part des jams de la jammeuse où elle est lead, en %
};

export function percentage(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

// Taux de lead par ligne, sur les jams joués par chaque ligne
export function lineLeadRates(jams: JamType[], lines: LineType[]): LineLeadRate[] {
  return lines
    .filter((line) => !EXCLUDED_LINES.includes(line.name))
    .map((line) => {
      const lineJams = jams.filter((jam) => jam.lineName === line.name);
      const leads = lineJams.filter((jam) => jam.lead).length;
      return { name: line.name, percentage: percentage(leads, lineJams.length) };
    });
}

// Pour chaque jammeuse ayant joué : points marqués, part des points totaux, taux de lead
export function jammerStats(jams: JamType[], players: PlayerType[]): JammerStat[] {
  const total = jams.reduce((sum, jam) => sum + jam.points, 0);

  return [...new Set(jams.map((jam) => jam.jammer))].map((playerId) => {
    const ownJams = jams.filter((jam) => jam.jammer === playerId);
    const points = ownJams.reduce((sum, jam) => sum + jam.points, 0);
    const leads = ownJams.filter((jam) => jam.lead).length;
    const player = players.find((candidate) => candidate.playerId === playerId);

    return {
      id: playerId,
      derbyName: player?.derbyName ?? playerId,
      name: player ? `${player.playerId} · ${player.derbyName}` : playerId,
      points,
      pointsShare: percentage(points, total),
      leadRate: percentage(leads, ownJams.length),
    };
  });
}
