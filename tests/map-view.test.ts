import { describe, expect, it } from "vitest";
import { places } from "@/lib/content";
import data from "@/lib/map/data.json";
import { blendViews, fitView, project, type Frame } from "@/lib/map/view";

const frame: Frame = { width: 1440, height: 800, pad: { left: 470, right: 150, top: 120, bottom: 120 } };
const home = { x: 0, y: 0 };

describe("drawn map", () => {
  it("has a spot and a road for every place in the list", () => {
    for (const p of places) {
      const spot = data.places.find((d) => d.id === p.id);
      expect(spot, p.id).toBeDefined();
      expect(spot!.route.startsWith("M0 0")).toBe(true);
      // The number on the page must agree with the drawn road to within 1.6 km.
      expect(Math.abs(spot!.km - Number(p.km))).toBeLessThan(1.6);
    }
  });
  it("keeps the house and the chosen place clear of the edges", () => {
    for (const spot of data.places) {
      const view = fitView([home, spot], frame, 1.5);
      for (const p of [project(home, view, frame), project(spot, view, frame)]) {
        expect(p.x).toBeGreaterThanOrEqual(469.9);
        expect(p.x).toBeLessThanOrEqual(1290.1);
        expect(p.y).toBeGreaterThanOrEqual(119.9);
        expect(p.y).toBeLessThanOrEqual(680.1);
      }
    }
  });
  it("moves from one view to the other and arrives exactly", () => {
    const a = { x: 0, y: 0, scale: 0.4 };
    const b = { x: 500, y: 200, scale: 1.4 };
    expect(blendViews(a, b, 0)).toEqual(a);
    expect(blendViews(a, b, 1).x).toBeCloseTo(500);
    expect(blendViews(a, b, 1).scale).toBeCloseTo(1.4);
    expect(blendViews(a, { ...a, x: 100 }, 0.5).x).toBeCloseTo(50);
  });
});
