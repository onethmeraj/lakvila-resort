import { describe, expect, it } from "vitest";
import { distanceFor, hourAt, shotAt, shots } from "@/lib/house/camera-path";

describe("camera path", () => {
  it("starts and ends exactly on the planned shots", () => {
    expect(shotAt(0)).toEqual(shots[0]);
    expect(shotAt(-3).turn).toBe(shots[0].turn);
    expect(shotAt(99).turn).toBeCloseTo(shots[shots.length - 1].turn);
  });
  it("only ever turns one way, without a jump", () => {
    for (let p = 0; p < shots.length - 1; p += 0.01) {
      const step = shotAt(p + 0.01).turn - shotAt(p).turn;
      expect(step).toBeGreaterThanOrEqual(-1e-9);
      expect(step).toBeLessThan(1.2);
    }
  });
  it("stands still around each stop so the words can be read", () => {
    expect(shotAt(1.15).turn).toBeCloseTo(shots[1].turn);
    expect(shotAt(1.85).turn).toBeCloseTo(shots[2].turn);
  });
  it("steps back on narrow screens", () => {
    expect(distanceFor(shots[0], 18, 1.33)).toBeGreaterThan(distanceFor(shots[0], 18, 1.6));
    expect(distanceFor(shots[0], 18, 0.46)).toBeGreaterThan(distanceFor(shots[0], 18, 1.6));
  });
  it("is afternoon for the walk and night for the last line", () => {
    expect(hourAt(2)).toBeCloseTo(15.9);
    expect(hourAt(3)).toBeCloseTo(20.6);
  });
});
