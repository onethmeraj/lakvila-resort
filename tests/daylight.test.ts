import { describe, expect, it } from "vitest";
import { blendHours, daylightAt, formatHour, hourInKataragama, isDaytime, lightDirection, wrapHour } from "@/lib/house/daylight";

describe("daylight", () => {
  it("has no jump in the light at midnight or anywhere else in the day", () => {
    for (let h = 0; h < 24; h += 0.05) {
      const a = daylightAt(h);
      const b = daylightAt(h + 0.05);
      expect(Math.abs(a.sunPower - b.sunPower)).toBeLessThan(0.2);
      expect(Math.abs(a.lamps - b.lamps)).toBeLessThan(0.1);
      a.skyLow.forEach((v, i) => expect(Math.abs(v - b.skyLow[i])).toBeLessThan(0.08));
    }
  });
  it("swaps sun for moon only while the light is off", () => {
    expect(daylightAt(5.6).sunPower).toBeCloseTo(0);
    expect(daylightAt(18.8).sunPower).toBeCloseTo(0);
    expect(isDaytime(12)).toBe(true);
    expect(isDaytime(2)).toBe(false);
  });
  it("keeps the light above the ground at every hour", () => {
    for (let h = 0; h < 24; h += 0.1) expect(lightDirection(h)[1]).toBeGreaterThan(0.1);
  });
  it("lights the lamps at night and turns them off at noon", () => {
    expect(daylightAt(21).lamps).toBe(1);
    expect(daylightAt(12).lamps).toBe(0);
  });
  it("reads the clock in Sri Lanka, 5.5 hours ahead of UTC", () => {
    expect(hourInKataragama(new Date("2026-12-30T13:15:00Z"))).toBeCloseTo(18.75);
    expect(hourInKataragama(new Date("2026-12-30T20:00:00Z"))).toBeCloseTo(1.5);
  });
  it("goes the short way round the clock", () => {
    expect(blendHours(23, 1, 0.5)).toBeCloseTo(0);
    expect(blendHours(1, 23, 0.5)).toBeCloseTo(0);
    expect(blendHours(10, 14, 0.5)).toBeCloseTo(12);
    expect(wrapHour(-1)).toBe(23);
  });
  it("writes the hour the way people say it", () => {
    expect(formatHour(0)).toBe("12.00 am");
    expect(formatHour(12.5)).toBe("12.30 pm");
    expect(formatHour(18.7)).toBe("6.42 pm");
  });
});
