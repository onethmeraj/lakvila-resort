"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Duo } from "@/components/Duo";
import { clampCount, emailLink, enquiryMessage, formatDate, groupText, MAX_NIGHTS, MAX_PEOPLE, nightsText, type Enquiry } from "@/lib/booking";
import { groups, reasons } from "@/lib/content";
import { site, whatsappLink } from "@/lib/site";
import { Slippers } from "./Slippers";

type Step = "when" | "nights" | "reason" | "name" | "done";
const order: Step[] = ["when", "nights", "reason", "name", "done"];
const questions: Record<Step, [string, string]> = {
  when: ["and what day do you", "arrive?"],
  nights: ["how many nights will you", "stay?"],
  reason: ["what brings you", "here?"],
  name: ["last one. what is your", "name?"],
  done: ["thank you", ""],
};

/** The booking, as a short talk at the door. Four small answers become one message to the owner. */
export function PlanStay() {
  const [enquiry, setEnquiry] = useState<Enquiry>({ group: "a family", people: 6, date: "", nights: 2, reason: "the temple", name: "" });
  const [step, setStep] = useState<Step>("when");
  const [furthest, setFurthest] = useState(0);
  const [copied, setCopied] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const update = (change: Partial<Enquiry>) => setEnquiry((e) => ({ ...e, ...change }));
  const goTo = (next: Step) => {
    moved.current = true;
    setCopied(false);
    setStep(next);
    setFurthest((f) => Math.max(f, order.indexOf(next)));
  };
  /** After a change to an earlier answer, go back to where the visitor was. */
  const forward = () => goTo(furthest === order.length - 1 ? "done" : order[order.indexOf(step) + 1]);

  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);

  const group = groups.find((g) => g.value === enquiry.group) ?? groups[0];
  const message = enquiryMessage(enquiry);
  const whatsapp = whatsappLink(message);
  const name = enquiry.name.trim();
  const [small, big] = step === "done" ? ["thank you", name ? `${name}.` : "for coming."] : questions[step];

  const said: { step: Step; text: string }[] = [
    { step: "when", text: enquiry.date ? `arriving ${formatDate(enquiry.date)}` : "date not fixed yet" },
    { step: "nights", text: nightsText(enquiry.nights) },
    { step: "reason", text: `for ${enquiry.reason}` },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false); // The message is on the page, so it can still be selected by hand.
    }
  };

  return (
    <>
      <section id="stay" className="door" aria-labelledby="door-title">
        <div className="door-head container-page">
          <Duo id="door-title" small="so, who is" big="coming?" />
          <div className="door-groups" role="group" aria-label="Who is coming">
            {groups.map((g) => (
              <button key={g.value} type="button" aria-pressed={g.value === enquiry.group} onClick={() => update({ group: g.value, people: g.people })}>{g.label}</button>
            ))}
          </div>
        </div>
        <div className="door-step">
          <span className="door-mat" aria-hidden="true">welcome</span>
          <Slippers key={enquiry.group} group={enquiry.group} people={enquiry.people} />
        </div>
        <div className="door-foot container-page">
          <div className="counter">
            <button type="button" className="round" aria-label="One less person" disabled={enquiry.people <= 1} onClick={() => update({ people: clampCount(enquiry.people - 1, MAX_PEOPLE) })}>−</button>
            <p aria-live="polite"><b>{enquiry.people}</b> {enquiry.people === 1 ? "pair of slippers" : "pairs of slippers"}</p>
            <button type="button" className="round" aria-label="One more person" disabled={enquiry.people >= MAX_PEOPLE} onClick={() => update({ people: clampCount(enquiry.people + 1, MAX_PEOPLE) })}>+</button>
          </div>
          <p className="door-say">{group.text}</p>
        </div>
      </section>

      <section className="talk" aria-labelledby="talk-title">
        <div className="talk-row container-page">
          <div className="talk-host" aria-hidden="true"><Image src="/art/host-greeter.webp" alt="" width={245} height={880} /></div>
          <div className="talk-main">
            <p className="talk-said">
              {`You are ${groupText(enquiry.group, enquiry.people)}`}
              {said.slice(0, Math.min(furthest, said.length)).map((s) => (
                <span key={s.step}>, <button type="button" onClick={() => goTo(s.step)} aria-label={`Change: ${s.text}`}>{s.text}</button></span>
              ))}.
            </p>
            <h2 id="talk-title" ref={heading} tabIndex={-1} className="duo" key={step}>
              <span className="duo-small">{small}</span> <span className="duo-big">{big}</span>
            </h2>

            <div className="talk-answer" key={`${step}-answer`}>
              {step === "when" && (
                <form onSubmit={(e) => { e.preventDefault(); forward(); }}>
                  <label className="line-field">
                    <span>Pick a day</span>
                    <input type="date" value={enquiry.date} onChange={(e) => update({ date: e.target.value })} />
                  </label>
                  <button type="submit" className="btn" disabled={!enquiry.date}>That day</button>
                  <button type="button" className="quiet" onClick={() => { update({ date: "" }); forward(); }}>I do not know yet</button>
                </form>
              )}
              {step === "nights" && (
                <div className="nights">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" aria-label={nightsText(n)} onClick={() => { update({ nights: n }); forward(); }}>{n}</button>
                  ))}
                  <form onSubmit={(e) => { e.preventDefault(); forward(); }}>
                    <label className="line-field">
                      <span>Or longer</span>
                      <input type="number" inputMode="numeric" min={1} max={MAX_NIGHTS} value={enquiry.nights} onChange={(e) => update({ nights: clampCount(Number(e.target.value), MAX_NIGHTS) })} />
                    </label>
                    <button type="submit" className="btn">{nightsText(enquiry.nights)}</button>
                  </form>
                </div>
              )}
              {step === "reason" && (
                <div className="talk-choices">
                  {reasons.map((r) => (
                    <button key={r.value} type="button" onClick={() => { update({ reason: r.value }); forward(); }}>{r.label}</button>
                  ))}
                </div>
              )}
              {step === "name" && (
                <form onSubmit={(e) => { e.preventDefault(); goTo("done"); }}>
                  <label className="line-field is-wide">
                    <span>Your name</span>
                    <input type="text" autoComplete="given-name" maxLength={40} value={enquiry.name} onChange={(e) => update({ name: e.target.value })} />
                  </label>
                  <button type="submit" className="btn">{name ? "That is me" : "Skip this"}</button>
                </form>
              )}
              {step === "done" && (
                <div className="letter">
                  <p className="letter-lead">Here is your message. Press send and it comes straight to us.</p>
                  <pre>{message}</pre>
                  <div className="letter-send">
                    {whatsapp && <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>}
                    <a className={whatsapp ? "quiet" : "btn"} href={emailLink(site.email, message)}>Send by email</a>
                    <button type="button" className="quiet" onClick={copy}>{copied ? "Copied" : "Copy the message"}</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
