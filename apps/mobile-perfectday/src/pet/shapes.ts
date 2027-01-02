import { type Mood } from '@/rules/mood';

/** A part of the drawing. Ellipses can turn around a point. */
export type Shape =
  | {
      cx: number;
      cy: number;
      fill: string;
      kind: 'ellipse';
      opacity?: number;
      rx: number;
      ry: number;
      turn?: { angle: number; x: number; y: number };
    }
  | {
      d: string;
      fill?: string;
      kind: 'path';
      opacity?: number;
      stroke?: string;
      width?: number;
    };

const INK = '#33263b';
const BODY = '#ffd766';
const SHADE = '#f6bd45';
const BELLY = '#fff3cf';
const PETALS = ['#ff9d4d', '#ffb765'];
const RING = '#ff7f4a';
const CHEEK = '#ff9a8a';

const X = 130;
const FLOOR = 222;

type Look = {
  /** The part of the drawing to show, so a small pet fills its place too. */
  box: readonly [x: number, y: number, width: number, height: number];
  /** How many petals, how far they spread, and how long and wide they are. */
  mane: readonly [count: number, span: number, length: number, width: number];
  /** Petals of a second ring behind the mane. */
  ring: number;
  size: number;
};

/** Each level adds petals, from a few on its head to two full rings. */
const looks: readonly Look[] = [
  { box: [56, 90, 148, 146], mane: [3, 20, 76, 12], ring: 0, size: 0.72 },
  { box: [36, 70, 188, 168], mane: [9, 104, 88, 13], ring: 0, size: 0.82 },
  { box: [29, 60, 202, 178], mane: [11, 112, 96, 14], ring: 0, size: 0.87 },
  { box: [22, 51, 216, 187], mane: [13, 116, 102, 15], ring: 0, size: 0.92 },
  { box: [16, 44, 228, 194], mane: [14, 117, 106, 15.5], ring: 0, size: 0.96 },
  { box: [12, 38, 236, 200], mane: [15, 118, 110, 16], ring: 0, size: 1 },
  { box: [4, 22, 252, 216], mane: [15, 118, 110, 16], ring: 6, size: 1 },
  { box: [4, 22, 252, 216], mane: [15, 118, 110, 16], ring: 11, size: 1 },
  { box: [4, 22, 252, 216], mane: [15, 118, 110, 16], ring: 16, size: 1 },
];

export const getLook = (level: number): Look =>
  looks[Math.min(Math.max(level, 1), looks.length) - 1];

const droops: Record<Mood, number> = { calm: 0, happy: 0, need: 0.5, sad: 1 };

const makePetal = (
  { angle, length, width }: { angle: number; length: number; width: number },
  y: number,
  fill: string,
): Shape => ({
  cx: X,
  cy: y - length / 2,
  fill,
  kind: 'ellipse',
  rx: width,
  ry: length / 2,
  turn: { angle, x: X, y },
});

const makeMane = ({ mane, ring }: Look, y: number, droop: number): Shape[] => {
  const [count, span, length, width] = mane;

  return [
    ...Array.from({ length: ring }, (_, index) =>
      makePetal(
        { angle: (index - (ring - 1) / 2) * 16, length: 127, width: 15 },
        y,
        RING,
      ),
    ),
    ...Array.from({ length: count }, (_, index) => {
      const angle = -span + (2 * span * index) / (count - 1);

      return makePetal(
        {
          angle: angle * (1 + droop * 0.06),
          length: (length - Math.abs(angle) * 0.05) * (1 - droop * 0.07),
          width,
        },
        y,
        PETALS[index % 2],
      );
    }),
  ];
};

/** A soft rice ball that stands on the floor. */
const makeBody = (w: number, h: number): string =>
  [
    `M${X} ${FLOOR - 2 * h}`,
    `C${X + w * 0.78} ${FLOOR - 2 * h} ${X + w * 1.04} ${FLOOR - h * 1.1} ${X + w} ${FLOOR - h * 0.62}`,
    `C${X + w * 0.96} ${FLOOR - h * 0.1} ${X + w * 0.6} ${FLOOR} ${X} ${FLOOR}`,
    `C${X - w * 0.6} ${FLOOR} ${X - w * 0.96} ${FLOOR - h * 0.1} ${X - w} ${FLOOR - h * 0.62}`,
    `C${X - w * 1.04} ${FLOOR - h * 1.1} ${X - w * 0.78} ${FLOOR - 2 * h} ${X} ${FLOOR - 2 * h}Z`,
  ].join('');

const makeLine = (d: string, width: number, opacity = 1): Shape => ({
  d,
  kind: 'path',
  opacity,
  stroke: INK,
  width,
});

const makeSpot = (
  cx: number,
  cy: number,
  {
    fill,
    opacity,
    rx,
    ry = rx,
  }: {
    fill: string;
    opacity?: number;
    rx: number;
    ry?: number;
  },
): Shape => ({ cx, cy, fill, kind: 'ellipse', opacity, rx, ry });

const makeMouth = (mood: Mood, y: number, s: number): Shape[] => {
  const mouths: Record<Mood, () => Shape[]> = {
    calm: () => [
      makeLine(
        `M${X - 9 * s} ${y}q${4.5 * s} ${6 * s} ${9 * s} 0q${4.5 * s} ${6 * s} ${9 * s} 0`,
        3.8 * s,
      ),
    ],
    happy: () => [
      {
        d: `M${X - 10 * s} ${y - 3 * s}h${20 * s}q0 ${15 * s} ${-10 * s} ${15 * s}t${-10 * s} ${-15 * s}z`,
        fill: INK,
        kind: 'path',
        stroke: INK,
        width: 3 * s,
      },
      makeSpot(X, y + 8 * s, { fill: '#ff7f7c', rx: 5.4 * s, ry: 3.6 * s }),
    ],
    need: () => [
      makeSpot(X, y + 3 * s, { fill: INK, rx: 4.6 * s, ry: 5.4 * s }),
    ],
    sad: () => [
      makeLine(
        `M${X - 7 * s} ${y + 5 * s}q${7 * s} ${-7 * s} ${14 * s} 0`,
        3.8 * s,
      ),
    ],
  };

  return mouths[mood]();
};

const makeEye = (
  mood: Mood,
  [x, y]: readonly [number, number],
  s: number,
): Shape[] =>
  mood === 'happy'
    ? [
        makeLine(
          `M${x - 11 * s} ${y + 4 * s}q${11 * s} ${-15 * s} ${22 * s} 0`,
          5.5 * s,
        ),
      ]
    : [
        makeSpot(x, y, { fill: INK, rx: 13 * s, ry: 15.5 * s }),
        makeSpot(x - 3.5 * s, y - 5.5 * s, { fill: '#ffffff', rx: 5 * s }),
        makeSpot(x + 4 * s, y + 5 * s, { fill: '#ffffff', rx: 2.2 * s }),
      ];

const makeBrows = (mood: Mood, y: number, s: number): Shape[] =>
  mood === 'sad' || mood === 'need'
    ? [
        makeLine(
          `M${X - 39 * s} ${y - 20 * s}q${8 * s} ${-7 * s} ${15 * s} ${-7 * s}M${X + 39 * s} ${y - 20 * s}q${-8 * s} ${-7 * s} ${-15 * s} ${-7 * s}`,
          3.4 * s,
          0.75,
        ),
      ]
    : [];

const SIDES = [-1, 1] as const;

/** Every part of the little sun, from back to front. */
export const drawPet = (level: number, mood: Mood): Shape[] => {
  const look = getLook(level);
  const k = look.size;
  const w = 72 * k;
  const h = 64 * k;
  const middle = FLOOR - h;
  const eyes = middle - 8 * k;
  const s = k * 1.02;
  const isUp = mood === 'happy';
  const armY = middle + (isUp ? -6 : 14) * k;

  return [
    makeSpot(X, 230, { fill: INK, opacity: 0.1, rx: w * 0.95, ry: 7 }),
    ...makeMane(look, middle - 4 * k, droops[mood]),
    ...SIDES.map((side) =>
      makeSpot(X + side * 27 * k, FLOOR + 1, {
        fill: SHADE,
        rx: 17 * k,
        ry: 9.5 * k,
      }),
    ),
    ...SIDES.map((side): Shape => {
      const x = X + side * (w - 3 * k);

      return {
        cx: x,
        cy: armY,
        fill: SHADE,
        kind: 'ellipse',
        rx: 9.5 * k,
        ry: 18 * k,
        turn: { angle: side * (isUp ? 42 : -22), x, y: armY },
      };
    }),
    { d: makeBody(w, h), fill: BODY, kind: 'path' },
    makeSpot(X, FLOOR - h * 0.42, { fill: BELLY, rx: w * 0.56, ry: h * 0.36 }),
    ...SIDES.map((side) =>
      makeSpot(X + side * 43 * s, eyes + 15 * s, {
        fill: CHEEK,
        opacity: 0.75,
        rx: 10 * s,
        ry: 6.5 * s,
      }),
    ),
    ...SIDES.flatMap((side) => makeEye(mood, [X + side * 30 * s, eyes], s)),
    ...makeBrows(mood, eyes, s),
    ...makeMouth(mood, eyes + 13 * s, s),
  ];
};
