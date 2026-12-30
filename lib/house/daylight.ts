/**
 * The light in Kataragama at any hour. Pure functions, no 3D code, so the rules can be tested.
 * Hours run from 0 to 24 and wrap around.
 */
export type Rgb = readonly [number, number, number];

export interface Daylight {
  skyTop: Rgb;
  skyLow: Rgb;
  sun: Rgb;
  sunPower: number;
  ambientSky: Rgb;
  ambientGround: Rgb;
  ambientPower: number;
  /** 0 is off, 1 is fully lit. */
  lamps: number;
  stars: number;
  exposure: number;
}

const hex = (value: number): Rgb => [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];

type Key = Daylight & { hour: number };

const key = (
  hour: number,
  skyTop: number,
  skyLow: number,
  sun: number,
  sunPower: number,
  ambientSky: number,
  ambientGround: number,
  ambientPower: number,
  lamps: number,
  stars: number,
  exposure: number,
): Key => ({
  hour,
  skyTop: hex(skyTop),
  skyLow: hex(skyLow),
  sun: hex(sun),
  sunPower,
  ambientSky: hex(ambientSky),
  ambientGround: hex(ambientGround),
  ambientPower,
  lamps,
  stars,
  exposure,
});

/** Sorted by hour. The sun and the moon share one light, so its power is 0 when they swap (5.6 and 18.8). */
const keys: Key[] = [
  key(0, 0x050d22, 0x15304a, 0x9db8ff, 0.75, 0x42609a, 0x16241c, 0.9, 1, 1, 1.08),
  key(4.6, 0x0a1734, 0x2a4764, 0x9db8ff, 0.55, 0x4a68a4, 0x18261e, 0.8, 1, 0.9, 1.05),
  key(5.6, 0x23406f, 0xe0917a, 0xffb489, 0, 0x7d8dbb, 0x2c3324, 1.1, 0.8, 0.25, 1.05),
  key(6.6, 0x3f76a8, 0xf7bd86, 0xffb36b, 2.3, 0xa9bcd6, 0x4a4a2c, 1.25, 0.25, 0, 1),
  key(9, 0x1f6fb8, 0xa9d3e6, 0xfff0d6, 3.4, 0xc2dbf2, 0x67683a, 1.9, 0, 0, 0.98),
  key(12.5, 0x1763ad, 0xa3cfe6, 0xfffaf0, 3.7, 0xcbe1f5, 0x74733f, 2, 0, 0, 0.96),
  key(15.6, 0x1e65a8, 0xb4d6e0, 0xffdfa6, 3.3, 0xbfd3e6, 0x6d6336, 1.75, 0, 0, 0.98),
  key(16.9, 0x2f649f, 0xf0cc94, 0xffc787, 3.1, 0xb4c2d8, 0x65552f, 1.5, 0.15, 0, 1),
  key(17.8, 0x3d5f97, 0xffb066, 0xff9a4a, 2.7, 0xa7a6c4, 0x5b4127, 1.15, 0.55, 0, 1.02),
  key(18.8, 0x1c2c5e, 0xd9694c, 0xff7a4a, 0, 0x6d74ab, 0x332a26, 1.35, 1, 0.3, 1.1),
  key(20, 0x08132e, 0x274063, 0x9db8ff, 0.6, 0x4a66a2, 0x18261e, 1.05, 1, 0.9, 1.1),
  key(24, 0x050d22, 0x15304a, 0x9db8ff, 0.75, 0x42609a, 0x16241c, 0.9, 1, 1, 1.08),
];

export const wrapHour = (hour: number): number => ((hour % 24) + 24) % 24;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function daylightAt(rawHour: number): Daylight {
  const hour = wrapHour(rawHour);
  const next = keys.findIndex((k) => k.hour > hour);
  const b = keys[next];
  const a = keys[next - 1];
  const t = (hour - a.hour) / (b.hour - a.hour);
  return {
    skyTop: mixRgb(a.skyTop, b.skyTop, t),
    skyLow: mixRgb(a.skyLow, b.skyLow, t),
    sun: mixRgb(a.sun, b.sun, t),
    sunPower: mix(a.sunPower, b.sunPower, t),
    ambientSky: mixRgb(a.ambientSky, b.ambientSky, t),
    ambientGround: mixRgb(a.ambientGround, b.ambientGround, t),
    ambientPower: mix(a.ambientPower, b.ambientPower, t),
    lamps: mix(a.lamps, b.lamps, t),
    stars: mix(a.stars, b.stars, t),
    exposure: mix(a.exposure, b.exposure, t),
  };
}

export const isDaytime = (hour: number): boolean => wrapHour(hour) >= 5.6 && wrapHour(hour) < 18.8;

/** Direction from the house to the sun, or to the moon at night. The house front faces +z. */
export function lightDirection(rawHour: number): Rgb {
  const hour = wrapHour(rawHour);
  const angle = isDaytime(hour)
    ? ((hour - 5.6) / (18.8 - 5.6)) * Math.PI
    : (((hour + 24 - 18.8) % 24) / (24 - 13.2)) * Math.PI;
  return [-Math.cos(angle) * 0.95, Math.sin(angle) * 0.82 + 0.14, 0.62];
}

/** Moves from one hour to another the short way round the clock. t runs from 0 to 1. */
export function blendHours(from: number, to: number, t: number): number {
  const gap = ((((to - from) % 24) + 36) % 24) - 12;
  return wrapHour(from + gap * t);
}

/** The hour right now in Sri Lanka, wherever the visitor is. */
export function hourInKataragama(now: Date = new Date()): number {
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes() + 330;
  return wrapHour(minutes / 60);
}

export function formatHour(rawHour: number): string {
  const total = Math.floor(wrapHour(rawHour) * 60 + 0.001) % 1440;
  const hours = Math.floor(total / 60);
  const minutes = String(total % 60).padStart(2, "0");
  return `${hours % 12 || 12}.${minutes} ${hours < 12 ? "am" : "pm"}`;
}
