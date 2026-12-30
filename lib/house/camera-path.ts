/** Where the camera stands as the visitor scrolls. Pure functions, no 3D code. */
export interface Shot {
  /** Angle around the house in degrees. 0 looks straight at the front door. It only ever grows, so the house turns one way. */
  turn: number;
  /** Degrees above the ground. */
  lift: number;
  /** The point the camera looks at. */
  look: readonly [number, number, number];
  /** Metres that fit from top to bottom on a wide screen, and from side to side on a phone. */
  wide: number;
  tall: number;
  /** Moves the house across the frame to leave room for words. Share of the screen, right and down are positive. */
  wideShift: readonly [number, number];
  tallShift: readonly [number, number];
}

/** One shot for the welcome, then one for each line that is said on the way round. */
export const shots: readonly Shot[] = [
  { turn: -24, lift: 13, look: [0, 2.2, 1.5], wide: 27, tall: 26, wideShift: [0.215, 0.1], tallShift: [0, 0.04] },
  { turn: 8, lift: 10, look: [0, 2.2, 1.5], wide: 24, tall: 25, wideShift: [0.2, 0.1], tallShift: [0, 0.1] },
  { turn: 44, lift: 11, look: [0, 2.2, 1.5], wide: 24, tall: 25, wideShift: [0.2, 0.1], tallShift: [0, 0.1] },
  { turn: 72, lift: 13, look: [0, 2.2, 1.5], wide: 25, tall: 26, wideShift: [0.2, 0.09], tallShift: [0, 0.1] },
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixAll = <T extends readonly number[]>(a: T, b: T, t: number) => a.map((v, i) => mix(v, b[i], t)) as unknown as T;

/** The share of each step where the house stands still, so the words can be read. */
const REST = 0.2;

/** progress counts in shots: 0 is the first, 1 the second, 1.5 is half way to the third. */
export function shotAt(progress: number): Shot {
  const last = shots.length - 1;
  const p = Math.min(last, Math.max(0, progress));
  const i = Math.min(last - 1, Math.floor(p));
  const raw = Math.min(1, Math.max(0, (p - i - REST) / (1 - REST * 2)));
  const t = raw * raw * (3 - 2 * raw);
  const a = shots[i];
  const b = shots[i + 1];
  return {
    turn: mix(a.turn, b.turn, t),
    lift: mix(a.lift, b.lift, t),
    look: mixAll(a.look, b.look, t),
    wide: mix(a.wide, b.wide, t),
    tall: mix(a.tall, b.tall, t),
    wideShift: mixAll(a.wideShift, b.wideShift, t),
    tallShift: mixAll(a.tallShift, b.tallShift, t),
  };
}

/** How far back the camera stands so the shot fits the shape of the screen. */
export function distanceFor(shot: Shot, fov: number, aspect: number): number {
  const half = Math.tan((fov * Math.PI) / 360);
  // The wide shots are planned for a 16 by 10 screen. Anything narrower steps back to keep its margins.
  // An upright tablet steps back too, so the trees stay below the title.
  return aspect < 0.9 ? Math.max(shot.tall / aspect, 45) / 2 / half : (shot.wide / 2 / half) * Math.max(1, 1.6 / aspect);
}

/** The hour the light should show. Late afternoon for the walk, night for the last line. */
export function hourAt(progress: number): number {
  const t = Math.min(1, Math.max(0, (progress - 2.2) / 0.55));
  return mix(15.9, 20.6, t * t * (3 - 2 * t));
}
