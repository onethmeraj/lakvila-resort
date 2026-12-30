"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { festivalPhotos } from "@/lib/content";
import type { FeatherFan } from "@/lib/house/feather-fan";
import { useScrollVar } from "@/lib/scroll";
import { Duo } from "./Duo";

/** The town in three quiet screens: the welcome, the peacock and the festival. */
export function Kataragama() {
  return (
    <>
      <section id="kataragama" className="town" aria-labelledby="town-title">
        <Image src="/art/stupa.webp" alt="" fill sizes="100vw" className="town-art" />
        <div className="town-say container-page">
          <Duo id="town-title" small="welcome to" big="kataragama" />
          <p>The temple is about 4 km from your bed. Close enough to go twice in one day.</p>
        </div>
      </section>
      <PeacockFan />
      <Festival />
    </>
  );
}

/** The mask looks across at the people and the elephant. */
function Festival() {
  const photos = useRef<HTMLDivElement>(null);
  useScrollVar(photos, 1, 0.55);
  return (
      <section className="festival" aria-labelledby="festival-title">
        <Image src="/art/festival-mask.webp" alt="A painted red and gold Sri Lankan mask" width={1440} height={1226} className="festival-art" />
        <div className="festival-say container-page">
          <Duo id="festival-title" small="come in july or august and" big="hear the drums." />
          <p>That is when the Esala festival usually fills the town. The dates follow the full moon, so ask us early.</p>
          <div ref={photos} className="festival-photos">
            {festivalPhotos.map((p) => (
              <figure key={p.photo} className={"wide" in p ? "is-wide" : undefined}>
                <span><Image src={p.photo} alt={p.alt} fill sizes={"wide" in p ? "(min-width: 768px) 50vw, 92vw" : "(min-width: 768px) 24vw, 46vw"} style={{ objectPosition: p.focus }} /></span>
                <figcaption>{p.text}{p.credit && <small>{p.credit}</small>}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
  );
}

/** A peacock tail that opens behind the name of the town as the visitor arrives. */
function PeacockFan() {
  const area = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = area.current;
    const target = canvas.current;
    if (!el || !target) return;
    let fan: FeatherFan | null = null;
    let gone = false;
    let loading = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onScroll = () => {
      const top = el.getBoundingClientRect().top / window.innerHeight;
      fan?.setOpen(still ? 1 : (0.75 - top) / 0.7);
    };
    const onPointer = (e: PointerEvent) => {
      const r = target.getBoundingClientRect();
      fan?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, 1 - (e.clientY - r.top) / r.height);
    };
    const sizes = new ResizeObserver(() => fan?.resize());
    // Loaded only when the visitor gets close, and paused when it is off screen.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return fan?.stop();
        if (fan) return fan.start();
        if (loading) return;
        loading = true;
        import("@/lib/house/feather-fan")
          .then((m) => {
            if (gone) return;
            fan = new m.FeatherFan(target, still);
            onScroll();
            fan.start();
            sizes.observe(target);
          })
          .catch(() => {}); // No WebGL: the name still stands on its own.
      },
      { rootMargin: "40% 0px" },
    );
    watch.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onPointer);
    return () => {
      gone = true;
      watch.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onPointer);
      fan?.dispose();
    };
  }, []);

  return (
    <section ref={area} className="fan" aria-label="The peacock of Kataragama">
      <canvas ref={canvas} aria-hidden="true" />
      <p className="fan-name" lang="si">කතරගම</p>
      <div className="fan-meet">
        <figure>
          <span><Image src="/photos/peacock.webp" alt="A blue peacock with its crest up, looking to the right" fill sizes="(min-width: 768px) 320px, 70vw" /></span>
          <figcaption><small>Photo: travelparkceylon.com</small></figcaption>
        </figure>
        <p className="fan-say">The peacock belongs to the god of this town. Look for it on the temple gate, then look up into the trees.</p>
      </div>
    </section>
  );
}
