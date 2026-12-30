"use client";

import Image from "next/image";
import { useRef } from "react";
import { useScrollVar } from "@/lib/scroll";

/** The greeting. The two hosts walk towards each other as the ring is painted. */
export function Ayubowan() {
  const ref = useRef<HTMLElement>(null);
  useScrollVar(ref, 0.8, 0);
  return (
    <section ref={ref} className="ayubowan" aria-labelledby="ayubowan-title">
      <div className="ayubowan-art" aria-hidden="true">
        <span className="ayubowan-ring" />
        <Image src="/art/host-giver.webp" alt="" width={336} height={880} className="ayubowan-giver" />
        <Image src="/art/host-greeter.webp" alt="" width={245} height={880} className="ayubowan-greeter" />
      </div>
      <div className="ayubowan-say">
        <h2 id="ayubowan-title" className="duo">
          <span className="duo-small">first, we say</span> <span className="duo-big">ayubowan.</span>
        </h2>
        <p>It means may you live long. Every visit starts with it.</p>
        <p className="ayubowan-tongues"><span lang="si">ආයුබෝවන්</span> <span lang="ta">வணக்கம்</span></p>
      </div>
    </section>
  );
}
