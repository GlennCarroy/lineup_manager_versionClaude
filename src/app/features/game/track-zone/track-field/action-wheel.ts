// Roue d'action ouverte sur une zone du track : trois secteurs en éventail (Points, Kicked out, Def. lost),
// toujours tourné vers le centre du track.

export type WheelKey = 'win' | 'loss' | 'line';

export type WheelWedge = {
  key: WheelKey;
  path: string; // chemin SVG du secteur, dans le repère de la roue
  labelX: number; // centre du libellé (px), dans le repère de la roue
  labelY: number;
};

// Dimensions de la roue (px)
export const WHEEL_OUTER = 88;
export const WHEEL_INNER = 34;
export const WHEEL_GROW = 8; // le secteur survolé s'agrandit
export const WHEEL_SIZE = 2 * (WHEEL_OUTER + WHEEL_GROW) + 4;
export const WHEEL_CENTER = WHEEL_SIZE / 2;
const LABEL_RADIUS = (WHEEL_OUTER + WHEEL_INNER) / 2;

// Secteurs de l'éventail, en degrés autour de la direction du centre du track.
// Sens horaire à l'écran (y vers le bas), ordre identique partout : win → loss → line
const FAN_OFFSETS: Record<WheelKey, [number, number]> = { win: [-87, -31], loss: [-28, 28], line: [31, 87] };

const rad = (degrees: number): number => (degrees * Math.PI) / 180;

function point(angle: number, radius: number): string {
  const x = WHEEL_CENTER + radius * Math.cos(rad(angle));
  const y = WHEEL_CENTER + radius * Math.sin(rad(angle));
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function wedgePath(from: number, to: number, outer: number): string {
  return [
    `M ${point(from, outer)}`,
    `A ${outer} ${outer} 0 0 1 ${point(to, outer)}`,
    `L ${point(to, WHEEL_INNER)}`,
    `A ${WHEEL_INNER} ${WHEEL_INNER} 0 0 0 ${point(from, WHEEL_INNER)}`,
    'Z',
  ].join(' ');
}

// x, y : point cliqué. trackCenter : centre du track, vers lequel s'ouvre l'éventail. hovered : secteur survolé, agrandi
export function buildWheel(
  x: number,
  y: number,
  trackCenter: { x: number; y: number },
  hovered: WheelKey | null,
): WheelWedge[] {
  const towardCenter = (Math.atan2(trackCenter.y - y, trackCenter.x - x) * 180) / Math.PI;

  return (['win', 'loss', 'line'] as const).map((key) => {
    const from = towardCenter + FAN_OFFSETS[key][0];
    const to = towardCenter + FAN_OFFSETS[key][1];
    const middle = (from + to) / 2;
    return {
      key,
      path: wedgePath(from, to, hovered === key ? WHEEL_OUTER + WHEEL_GROW : WHEEL_OUTER),
      labelX: WHEEL_CENTER + LABEL_RADIUS * Math.cos(rad(middle)),
      labelY: WHEEL_CENTER + LABEL_RADIUS * Math.sin(rad(middle)),
    };
  });
}
