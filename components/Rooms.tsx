"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { rooms } from "@/lib/content";
import { Duo } from "./Duo";

/** One quiet row of photos. Swipe, drag or use the arrows. */
export function Rooms() {
  const reel = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = reel.current;
    if (!el) return;
    let queued = 0;
    const read = () => {
      queued = 0;
      const middle = el.scrollLeft + el.clientWidth / 2;
      const gaps = [...el.children].map((c) => Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - middle));
      setActive(gaps.indexOf(Math.min(...gaps)));
    };
    const onScroll = () => {
      queued ||= requestAnimationFrame(read);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(queued);
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const go = (index: number) => {
    const el = reel.current;
    const card = el?.children[Math.min(rooms.length - 1, Math.max(0, index))] as HTMLElement | undefined;
    if (!el || !card) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? "auto" : "smooth" });
  };

  // A mouse cannot swipe, so let it pull the row along. Touch keeps the browser's own scrolling.
  const drag = useRef<{ x: number; left: number; speed: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, speed: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = "true";
  };
  const onMove = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!drag.current) return;
    drag.current.speed = e.movementX;
    e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
  };
  const onUp = (e: React.PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const el = e.currentTarget;
    delete el.dataset.dragging;
    const moved = e.clientX - d.x;
    if (Math.abs(moved) < 6) return;
    const middle = el.scrollLeft + el.clientWidth / 2 - d.speed * 8;
    const gaps = [...el.children].map((c) => Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - middle));
    go(gaps.indexOf(Math.min(...gaps)));
  };

  return (
    <section id="rooms" className="rooms" aria-labelledby="rooms-title">
      <div className="rooms-head container-page">
        <Duo id="rooms-title" small="now come" big="inside." />
        <div className="rooms-move">
          <button type="button" className="round" aria-label="Previous photo" disabled={active === 0} onClick={() => go(active - 1)}><Arrow back /></button>
          <button type="button" className="round" aria-label="Next photo" disabled={active === rooms.length - 1} onClick={() => go(active + 1)}><Arrow /></button>
        </div>
      </div>
      <ul ref={reel} className="reel" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} tabIndex={0} aria-label="Photos of the house">
        {rooms.map((room, i) => (
          <li key={room.photo} data-active={i === active}>
            <Image src={room.photo} alt={room.alt} width={room.width} height={room.height} sizes={room.width > room.height ? "(min-width: 900px) 1000px, 86vw" : "(min-width: 900px) 420px, 66vw"} draggable={false} />
            <h3>{room.title}</h3>
            <p>{room.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" />
    </svg>
  );
}
