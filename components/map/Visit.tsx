"use client";

import { useEffect, useRef, useState } from "react";
import { Duo } from "@/components/Duo";
import { places } from "@/lib/content";
import { directionsLink, mapLink, site } from "@/lib/site";
import { DrawnMap } from "./DrawnMap";
import { PlaceIcon } from "./icons";

/** Where the house is, and how far everything else is from it. The list and the map move together. */
export function Visit() {
  const [active, setActive] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const byHand = useRef(false);

  /** On a phone the list is a row of cards, so bring the chosen one into the middle. */
  const pick = (id: string) => {
    setActive(id);
    const el = list.current;
    const card = el?.querySelector<HTMLElement>(`[data-place="${id}"]`);
    if (!el || !card || el.scrollWidth <= el.clientWidth + 2) return;
    byHand.current = true;
    el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: "smooth" });
    window.setTimeout(() => (byHand.current = false), 700);
  };

  // Swiping the cards moves the map.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let wait = 0;
    const onScroll = () => {
      window.clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (byHand.current || el.scrollWidth <= el.clientWidth + 2) return;
        const middle = el.scrollLeft + el.clientWidth / 2;
        const cards = [...el.querySelectorAll<HTMLElement>("[data-place]")];
        const gaps = cards.map((c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle));
        setActive(cards[gaps.indexOf(Math.min(...gaps))].dataset.place ?? null);
      }, 110);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(wait);
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section id="visit" className="visit" aria-labelledby="visit-title">
      <div className="visit-head container-page">
        <Duo id="visit-title" small="you will find us" big="right here." />
        <div className="visit-facts">
          <p>{site.address.slice(0, 2).join(", ")}<br />{site.address.slice(2).join(", ")}</p>
          <p>Open 24 hours, every day.<br />Late arrivals are fine.</p>
          <a className="btn" href={mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
        </div>
      </div>
      <div className="visit-map">
        <DrawnMap active={active} onPick={pick} />
        <div className="visit-near">
          <p className="visit-ask">Where to first?</p>
          <ul ref={list}>
            {places.map((p) => (
              <li key={p.id} data-place={p.id} data-active={active === p.id}>
                <button type="button" aria-expanded={active === p.id} onClick={() => pick(p.id)}>
                  <PlaceIcon name={p.icon} />
                  <span>{p.name}</span>
                  <b>{p.km} km</b>
                </button>
                <div className="visit-more">
                  <p>{p.text}</p>
                  <p>About {p.minutes} minutes by road. <a href={directionsLink(p.name)} target="_blank" rel="noopener noreferrer">Directions</a></p>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="visit-reset" hidden={!active} onClick={() => setActive(null)}>See the whole map</button>
        </div>
        <p className="visit-credit">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></p>
      </div>
    </section>
  );
}
