"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { places } from "@/lib/content";
import data from "@/lib/map/data.json";
import { blendViews, fitView, project, viewBox, type Frame, type MapView } from "@/lib/map/view";
import { PlaceIcon } from "./icons";

const HOME = { x: 0, y: 0 };
const spots = new Map(data.places.map((p) => [p.id, p]));
const spotOf = (id: string) => spots.get(id) ?? HOME;
/** Room for the list on the left. It lines up with the page margin, so it moves in on very wide screens. */
const roomWide = (width: number) => ({ left: Math.max(64, width / 2 - 640) + 420, right: 150, top: 120, bottom: 120 });
const roomTall = { left: 88, right: 50, top: 84, bottom: 64 };

/** The country round the house, drawn from OpenStreetMap. Choosing a place draws the road to it. */
export function DrawnMap({ active, onPick }: { active: string | null; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const view = useRef<MapView | null>(null);
  const frameId = useRef(0);

  const measure = useCallback((): Frame => {
    const width = box.current?.clientWidth ?? 1200;
    const height = box.current?.clientHeight ?? 700;
    return { width, height, pad: width > 1180 ? roomWide(width) : roomTall };
  }, []);

  /** Draws one view: the paper moves inside the SVG, the pins move on top and keep their size. */
  const draw = useCallback((v: MapView) => {
    const frame = measure();
    view.current = v;
    svg.current?.setAttribute("viewBox", viewBox(v, frame));
    svg.current?.style.setProperty("--px", String(1 / v.scale)); // one screen pixel, for the road

    box.current?.querySelectorAll<HTMLElement>("[data-x]").forEach((el) => {
      const p = project({ x: Number(el.dataset.x), y: Number(el.dataset.y) }, v, frame);
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    });
  }, [measure]);

  const goal = useCallback((): MapView => {
    const near = places.filter((p) => p.id !== "tissamaharama").map((p) => spotOf(p.id));
    return fitView(active ? [HOME, spotOf(active)] : [HOME, ...near], measure(), active ? 1.5 : 1.1);
  }, [active, measure]);

  useEffect(() => {
    const from = view.current;
    const to = goal();
    cancelAnimationFrame(frameId.current);
    if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(to);
    } else {
      const began = performance.now();
      const run = () => {
        const t = Math.min(1, (performance.now() - began) / 1100);
        draw(blendViews(from, to, 1 - Math.pow(1 - t, 4)));
        if (t < 1) frameId.current = requestAnimationFrame(run);
      };
      frameId.current = requestAnimationFrame(run);
    }
    const onResize = () => draw(goal());
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frameId.current);
      window.removeEventListener("resize", onResize);
    };
  }, [draw, goal]);

  const route = data.places.find((p) => p.id === active)?.route;

  return (
    <div ref={box} className="map" data-chosen={active !== null}>
      <svg ref={svg} className="map-paper" preserveAspectRatio="none" aria-hidden="true">
        <path d={data.forest} className="map-forest" />
        <path d={data.lakes} className="map-lake" />
        <path d={data.river} className="map-river" />
        <path d={data.lanes} className="map-lane" />
        <path d={data.minor} className="map-minor" />
        <path d={data.major} className="map-major" />
        {route && <path key={active} d={route} className="map-route" pathLength={1} />}
      </svg>
      <span className="map-word" data-x={-215} data-y={-52} aria-hidden="true"><i>Kataragama town</i></span>
      <span className="map-word" data-x={820} data-y={330} aria-hidden="true"><i>Yala forest</i></span>
      {places.map((p) => (
        <button key={p.id} type="button" className="pin" data-x={spotOf(p.id).x} data-y={spotOf(p.id).y} data-side={p.side} aria-pressed={active === p.id} aria-label={`${p.name}, about ${p.km} km`} onClick={() => onPick(p.id)}>
          <span className="pin-mark"><PlaceIcon name={p.icon} />{"photo" in p && active === p.id && <Image src={p.photo} alt="" width={160} height={284} />}</span>
          <span className="pin-label"><b>{p.name}</b> {p.km} km</span>
        </button>
      ))}
      <div className="pin-home" data-x={0} data-y={0}>
        <span><Image src="/logo-matte.png" alt="Lakvila Resort" width={74} height={74} /></span>
      </div>
    </div>
  );
}
