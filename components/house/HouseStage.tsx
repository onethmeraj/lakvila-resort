"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Duo } from "@/components/Duo";
import { walk } from "@/lib/content";
import { hourAt, shots } from "@/lib/house/camera-path";
import { formatHour, hourInKataragama } from "@/lib/house/daylight";
import type { HouseScene } from "@/lib/house/scene";
import { site } from "@/lib/site";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The welcome and the walk round the house. The model stays in place and turns one way as the visitor scrolls.
 * Only one thing is said at a time, and the day ends on the last line.
 */
export function HouseStage() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HouseScene | null>(null);
  const [step, setStep] = useState(0);
  const [clock, setClock] = useState("");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // The real time at the house, wherever the visitor is.
  useEffect(() => {
    const tell = () => setClock(formatHour(hourInKataragama()));
    tell();
    const id = window.setInterval(tell, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const section = wrap.current;
    if (!el || !section) return;
    let gone = false;
    let stopScene = () => {};
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 820px)").matches;

    // The words and the colour of the page work even when the 3D scene cannot start.
    const onScroll = () => {
      const p = Math.min(shots.length - 1, Math.max(0, -section.getBoundingClientRect().top / window.innerHeight));
      const hour = hourAt(p);
      setStep(Math.round(p));
      section.style.setProperty("--walk", clamp01(p).toFixed(3));
      section.style.setProperty("--night", clamp01((hour - 16.6) / 3).toFixed(3));
      scene.current?.setProgress(p);
      scene.current?.setHour(hour);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Build the 3D scene after the page is on screen, so the text never waits for it.
    import("@/lib/house/scene")
      .then(({ HouseScene }) => {
        if (gone) return;
        const s = new HouseScene(el, { small, still });
        scene.current = s;
        const p = Math.min(shots.length - 1, Math.max(0, -section.getBoundingClientRect().top / window.innerHeight));
        s.setProgress(p, true);
        s.setHour(hourAt(p), true);
        s.render();
        setReady(true);
        const watch = new IntersectionObserver(([entry]) => (entry.isIntersecting ? s.start() : s.stop()));
        const sizes = new ResizeObserver(() => s.resize());
        watch.observe(section);
        sizes.observe(el);
        stopScene = () => {
          watch.disconnect();
          sizes.disconnect();
          s.dispose();
          scene.current = null;
        };
      })
      .catch(() => setFailed(true)); // No WebGL: the owner's photo takes the place of the model.
    return () => {
      gone = true;
      window.removeEventListener("scroll", onScroll);
      stopScene();
    };
  }, []);

  // Drag to turn the house, tap the peacock.
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") scene.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1);
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.x = e.clientX;
    d.y = e.clientY;
    scene.current?.turn(dx, e.pointerType === "mouse" ? dy : 0);
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current && drag.current.moved < 8 && scene.current?.tap(e.clientX, e.clientY)) wrap.current?.setAttribute("data-bird", "met");
    drag.current = null;
  };

  return (
    <section ref={wrap} id="top" className="stage" style={{ height: `${shots.length * 100}svh` }} aria-label="Welcome to Lakvila Resort">
      <div className="stage-pin">
        <span className="stage-sky" aria-hidden="true" />
        <Mandala />
        <span className="stage-sun" aria-hidden="true" />
        <svg className="stage-birds" viewBox="0 0 240 90" aria-hidden="true"><path d="M10 40q9-12 17 0q8-12 18-2M70 18q8-11 15 0q8-11 17-1M112 52q6-9 12 0q6-9 13-1M176 30q9-13 18 0q8-13 19-2" /></svg>
        {failed && <Image src="/photos/house-front.webp" alt="" width={1280} height={720} className="stage-photo" />}
        <canvas
          ref={canvas}
          className={`stage-canvas ${ready ? "is-ready" : ""}`}
          aria-hidden="true"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (drag.current = null)}
        />

        <div className="stage-front" aria-hidden="true">
          <Image src="/art/branch.webp" alt="" width={745} height={390} className="front-branch" priority />
          <svg className="front-wave" viewBox="0 0 1440 220" preserveAspectRatio="none">
            <path d="M0 28C190-14 330-8 480 38c170 54 300 146 540 150 180 2 300-70 420-142v174H0z" fill="#e2ad5b" />
            <path d="M0 40C190-2 330 6 480 52c170 54 300 143 540 146 180 2 300-60 420-130v152H0z" fill="#571217" />
          </svg>
          <Image src="/art/lotus-leaves.webp" alt="" width={1400} height={802} className="front-lotus" priority />
          <i /><i /><i />
        </div>

        <div className="hello container-page" data-on={step === 0}>
          <div className="hello-title">
            <p className="hello-place"><span>Sri Lanka</span></p>
            <Duo as="h1" small="welcome to" big="lakvila" />
          </div>
          <div className="hello-say">
            <p>A quiet village house in Kataragama, for you and your people.</p>
            <div>
              <a href={site.primaryCta.href} className="btn">{site.primaryCta.label}</a>
              <a href="#rooms" className="quiet">Look inside</a>
            </div>
            <p className="hello-time">{clock ? `It is ${clock} here and we are open.` : "We are open day and night."}</p>
          </div>
        </div>

        {walk.map((line, i) => (
          <div key={line.title} className="walk container-page" data-on={step === i + 1}>
            <div>
              <h2>{line.title}</h2>
              <p>{line.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** A lotus drawn in thin lines, like the moonstone at a temple door. It turns slowly with the scroll. */
function Mandala() {
  const ring = (count: number, petal: string) => Array.from({ length: count }, (_, i) => <path key={petal + i} d={petal} transform={`rotate(${(i * 360) / count})`} />);
  return (
    <svg className="stage-mandala" viewBox="-200 -200 400 400" aria-hidden="true">
      <circle r="34" /><circle r="42" /><circle r="118" />
      {ring(12, "M0-44C16-62 16-86 0-114C-16-86-16-62 0-44Z")}
      {ring(12, "M0-56C8-68 8-82 0-98C-8-82-8-68 0-56Z")}
      {ring(20, "M0-120C20-140 20-166 0-194C-20-166-20-140 0-120Z")}
      {ring(20, "M0-134C10-146 10-160 0-176C-10-160-10-146 0-134Z")}
    </svg>
  );
}
