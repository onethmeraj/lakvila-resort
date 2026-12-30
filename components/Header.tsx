"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

export function Header() {
  const [open, setOpen] = useState(false);
  // The first screen has its own button, so this one waits until that has scrolled away.
  const [past, setPast] = useState(false);

  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > window.innerHeight * 0.5);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="site-header" data-past={past || open}>
      <div className="site-header-row container-page">
        <a href="#top" className="logo-tab" onClick={() => setOpen(false)} aria-label={`${site.name}, back to the top`}>
          <Image src="/logo-matte.png" alt="" width={60} height={60} priority />
        </a>
        <nav aria-label="Main" className="site-nav">
          {site.nav.map((item) => (
            <a key={item.href} href={item.href}>{item.label}</a>
          ))}
        </nav>
        <a href={site.primaryCta.href} className="btn btn-small" data-past={past || open} onClick={() => setOpen(false)}>{site.primaryCta.label}</a>
        <button type="button" className="menu-button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
          <span aria-hidden="true" data-open={open} />
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="mobile-nav">
          {site.nav.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>
          ))}
        </nav>
      )}
    </header>
  );
}
