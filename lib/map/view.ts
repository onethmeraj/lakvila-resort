/** The maths behind the drawn map. Map units are 10 metres and the house is at 0, 0. */
export interface MapPoint {
  x: number;
  y: number;
}

export interface MapView {
  /** The map point in the middle of the clear part of the screen. */
  x: number;
  y: number;
  /** Pixels for each map unit. */
  scale: number;
}

export interface Frame {
  width: number;
  height: number;
  /** Pixels kept clear on each side, so a pin never sits under the list or its own label is cut. */
  pad: { left: number; right: number; top: number; bottom: number };
}

/** The view that shows every point inside the clear part of the frame, without zooming in past maxScale. */
export function fitView(points: readonly MapPoint[], frame: Frame, maxScale: number): MapView {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.max(40, frame.width - frame.pad.left - frame.pad.right);
  const h = Math.max(40, frame.height - frame.pad.top - frame.pad.bottom);
  const scale = Math.min(maxScale, w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, scale };
}

/** Where a map point lands on the screen, in pixels from the top left of the frame. */
export function project(p: MapPoint, view: MapView, frame: Frame): MapPoint {
  const { left, right, top, bottom } = frame.pad;
  return {
    x: (left + frame.width - right) / 2 + (p.x - view.x) * view.scale,
    y: (top + frame.height - bottom) / 2 + (p.y - view.y) * view.scale,
  };
}

/** The same view written as an SVG viewBox. */
export function viewBox(view: MapView, frame: Frame): string {
  const { left, right, top, bottom } = frame.pad;
  const x = view.x - (left + frame.width - right) / 2 / view.scale;
  const y = view.y - (top + frame.height - bottom) / 2 / view.scale;
  return [x, y, frame.width / view.scale, frame.height / view.scale].map((v) => v.toFixed(2)).join(" ");
}

/** Moves between two views. Scale is blended by ratio, so the zoom feels even. */
export function blendViews(a: MapView, b: MapView, t: number): MapView {
  const scale = a.scale * Math.pow(b.scale / a.scale, t);
  // Keep the movement in step with the zoom, or the target slides off the screen half way.
  const s = Math.abs(b.scale - a.scale) < 1e-4 ? t : (1 / a.scale - 1 / scale) / (1 / a.scale - 1 / b.scale);
  return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, scale };
}
