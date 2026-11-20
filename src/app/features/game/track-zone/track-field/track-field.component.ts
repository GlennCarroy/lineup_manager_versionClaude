import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';

import { TrackPassage } from '../../../../models/jam.model';
import { buildWheel, WHEEL_CENTER, WHEEL_SIZE, WheelKey } from './action-wheel';
import {
  TRACK_CENTER_MARKS,
  TRACK_INNER_PATH,
  TRACK_LANE_PATH,
  TRACK_OUTER_PATH,
  TRACK_SECTOR_BOUNDARIES,
  TRACK_VIEWBOX,
  TRACK_ZONES,
  TrackZone,
} from '../track-geometry';

// Nombre de passages par zone et par issue
export type TrackHeat = Record<string, { win: number; loss: number }>;

// Nombre de passages des blockers par zone
export type TrackCounts = Record<string, number>;

export type TrackLabels = { win: string; loss: string };

// Pastille blockers (unités SVG) : chiffre de 27 unités, soit ≈ 10 px quand le track fait 373 px de large (écran 1280×800)
export const BADGE_FONT_SIZE = 27;
export const BADGE_RADIUS = 19;
// Numéro de zone et pastille côte à côte, centrés ensemble sur la zone (≈ 60 unités sur 71 de large)
const NUMBER_SHIFT = -21;
const BADGE_SHIFT = 11;

// Couleurs des secteurs de la roue : remplissage, et texte lisible dessus
const WHEEL_COLORS: Record<WheelKey, { fill: string; text: string }> = {
  win: { fill: '#10b981', text: '#03140d' },
  loss: { fill: '#ff3b4a', text: '#1a0306' },
  line: { fill: '#fb923c', text: '#1c0d02' },
};

type Rgb = [number, number, number];

// « Win » : du vert clair au vert foncé, selon la part de passages gagnés
const WIN_LOW: Rgb = [220, 252, 231];
const WIN_HIGH: Rgb = [22, 101, 52];
// « Loss » : du jaune au rouge, selon la part de passages perdus
const LOSS_LOW: Rgb = [253, 224, 71];
const LOSS_HIGH: Rgb = [185, 28, 28];

// Nombre de passages à partir duquel le volume atteint 50 % (plafond doux, jamais 100 %)
const VOLUME_HALF = 4;
// Opacité maximale d'une couche
const OPACITY_MAX = 0.9;

// Couleur de fond d'une zone vide : la surface de la piste (#151922)
const BASE_SURFACE: Rgb = [21, 25, 34];

function blendRgb(from: Rgb, to: Rgb, ratio: number): Rgb {
  return from.map((channel, index) => Math.round(channel + (to[index] - channel) * ratio)) as Rgb;
}

function toCss(rgb: Rgb): string {
  return `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
}

function mix(from: Rgb, to: Rgb, ratio: number): string {
  return toCss(blendRgb(from, to, ratio));
}

// Part d'une issue dans la zone, entre 0 et 1, indépendante des autres zones
function share(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

// Volume de la zone : croît avec le nombre de passages, sans atteindre 100 %
function volume(total: number): number {
  return total / (total + VOLUME_HALF);
}

@Component({
  selector: 'app-track-field',
  templateUrl: './track-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closePopover()',
    // Un clic n'importe où ailleurs ferme le panneau ; le clic sur une zone ne remonte pas jusqu'ici
    '(document:click)': 'closePopover()',
  },
})
export class TrackFieldComponent {
  // Passages de la jammeuse
  readonly heat = input.required<TrackHeat>();
  readonly labels = input.required<TrackLabels>();
  // Passages de la ligne de blockers, affichés en pastille orange
  readonly blockerCounts = input<TrackCounts>({});
  readonly blockerLabel = input('Blockers');
  readonly enabled = input(false);
  // Texte affiché au centre du track
  readonly label = input('');

  readonly passageChosen = output<{ zoneId: string; outcome: TrackPassage['outcome'] }>();
  readonly blockerPassageChosen = output<{ zoneId: string }>();

  private readonly wrapper = viewChild.required<ElementRef<HTMLElement>>('wrapper');

  protected readonly viewBox = `0 0 ${TRACK_VIEWBOX.width} ${TRACK_VIEWBOX.height}`;
  protected readonly zones = TRACK_ZONES;
  protected readonly outerPath = TRACK_OUTER_PATH;
  protected readonly innerPath = TRACK_INNER_PATH;
  protected readonly lanePath = TRACK_LANE_PATH;
  protected readonly sectorBoundaries = TRACK_SECTOR_BOUNDARIES;
  protected readonly centerMarks = TRACK_CENTER_MARKS;
  protected readonly badgeFontSize = BADGE_FONT_SIZE;
  protected readonly badgeRadius = BADGE_RADIUS;

  // Zone ouverte, point cliqué et taille du track au moment du clic (px, relatifs au conteneur du track)
  protected readonly popover = signal<{ zone: TrackZone; x: number; y: number; trackCenter: { x: number; y: number } } | null>(
    null,
  );
  // Secteur survolé à la souris : il s'agrandit et les autres s'estompent
  protected readonly hovered = signal<WheelKey | null>(null);

  protected readonly wheelSize = WHEEL_SIZE;
  protected readonly wheelCenter = WHEEL_CENTER;

  // Roue d'action : position, secteurs, libellés et compteurs de la zone ouverte
  protected readonly wheel = computed(() => {
    const current = this.popover();
    if (current === null) {
      return null;
    }
    const hovered = this.hovered();
    const { win, loss } = this.heatOf(current.zone.id);
    const counts: Record<WheelKey, number> = { win, loss, line: this.blockerCount(current.zone) };
    const labels: Record<WheelKey, string> = { win: this.labels().win, loss: this.labels().loss, line: this.blockerLabel() };
    const wedges = buildWheel(current.x, current.y, current.trackCenter, hovered);

    return {
      left: current.x - WHEEL_CENTER,
      top: current.y - WHEEL_CENTER,
      zoneNumber: current.zone.number,
      zoneSide: current.zone.side === 'interne' ? 'int' : 'ext',
      wedges: wedges.map((wedge) => {
        const lit = hovered === null || hovered === wedge.key;
        return {
          ...wedge,
          label: labels[wedge.key],
          count: counts[wedge.key],
          fill: WHEEL_COLORS[wedge.key].fill,
          opacity: hovered === null ? 0.92 : lit ? 1 : 0.3,
          textColor: lit ? WHEEL_COLORS[wedge.key].text : 'rgba(255,255,255,0.6)',
        };
      }),
    };
  });

  protected zoneTitle(zone: TrackZone): string {
    const { win, loss } = this.heatOf(zone.id);
    return `${zone.id}: ${win} ${this.labels().win}, ${loss} ${this.labels().loss}, ${this.blockerCount(zone)} ${this.blockerLabel()}`;
  }

  protected blockerCount(zone: TrackZone): number {
    return this.blockerCounts()[zone.id] ?? 0;
  }

  // Le numéro se décale à gauche pour laisser la place à la pastille blockers
  protected numberX(zone: TrackZone): number {
    return this.blockerCount(zone) > 0 ? zone.center.x + NUMBER_SHIFT : zone.center.x;
  }

  protected badgeX(zone: TrackZone): number {
    return zone.center.x + BADGE_SHIFT;
  }

  // Couche verte : teinte selon la part de « win », opacité selon la part et le volume
  protected winFill(zone: TrackZone): string {
    const { win, loss } = this.heatOf(zone.id);
    return mix(WIN_LOW, WIN_HIGH, share(win, win + loss));
  }

  protected winOpacity(zone: TrackZone): number {
    const { win, loss } = this.heatOf(zone.id);
    const total = win + loss;
    return OPACITY_MAX * share(win, total) * volume(total);
  }

  // Couche jaune → rouge : teinte selon la part de « loss », opacité selon la part et le volume
  protected lossFill(zone: TrackZone): string {
    const { win, loss } = this.heatOf(zone.id);
    return mix(LOSS_LOW, LOSS_HIGH, share(loss, win + loss));
  }

  protected lossOpacity(zone: TrackZone): number {
    const { win, loss } = this.heatOf(zone.id);
    const total = win + loss;
    return OPACITY_MAX * share(loss, total) * volume(total);
  }

  // Numéro de zone : couleur à mi-chemin entre le blanc et le fond réel de la zone (surface + passages)
  protected zoneNumberColor(zone: TrackZone): string {
    const { win, loss } = this.heatOf(zone.id);
    const total = win + loss;
    let background = BASE_SURFACE;
    background = blendRgb(background, blendRgb(WIN_LOW, WIN_HIGH, share(win, total)), this.winOpacity(zone));
    background = blendRgb(background, blendRgb(LOSS_LOW, LOSS_HIGH, share(loss, total)), this.lossOpacity(zone));
    return toCss(blendRgb(background, [255, 255, 255], 0.5));
  }

  protected openPopover(event: MouseEvent, zone: TrackZone): void {
    event.stopPropagation();
    if (!this.enabled()) {
      return;
    }
    const rect = this.wrapper().nativeElement.getBoundingClientRect();
    // L'éventail s'ouvre sur le point cliqué, tourné vers le centre du track
    this.hovered.set(null);
    this.popover.set({
      zone,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      trackCenter: { x: rect.width / 2, y: rect.height / 2 },
    });
  }

  protected closePopover(): void {
    this.popover.set(null);
    this.hovered.set(null);
  }

  // Un clic sur un secteur enregistre le passage et referme la roue
  protected pick(key: WheelKey): void {
    const current = this.popover();
    if (current === null) {
      return;
    }
    if (key === 'line') {
      this.blockerPassageChosen.emit({ zoneId: current.zone.id });
    } else {
      this.passageChosen.emit({ zoneId: current.zone.id, outcome: key });
    }
    this.closePopover();
  }

  private heatOf(zoneId: string): { win: number; loss: number } {
    return this.heat()[zoneId] ?? { win: 0, loss: 0 };
  }
}
