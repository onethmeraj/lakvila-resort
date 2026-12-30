/**
 * One place for the resort's facts. Anything marked TODO is waiting on the owner.
 */
export const site = {
  name: "Lakvila Resort",
  tagline: "Your comfort, our hospitality",
  title: "Lakvila Resort, Kataragama | A private village stay for families, friends and pilgrims",
  description:
    "A village stay on Sithulpavva Road, Kataragama. Air conditioned rooms, a long open veranda, a kitchen and trees on every side. Open 24 hours.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "en",
  email: "lakvilaresort@gmail.com",
  /**
   * TODO: digits only, with country code and no plus sign, for example 94771234567.
   * While this is empty every WhatsApp button stays hidden and email is the main action.
   */
  whatsapp: "",
  address: ["Sithulpavva road", "Bodhirajapura", "Kataragama", "Sri Lanka"],
  mapQuery: "Lakvila Resort, Sithulpavva road, Bodhirajapura, Kataragama, Sri Lanka",
  primaryCta: { label: "Plan your stay", href: "#stay" },
  nav: [
    { label: "Rooms", href: "#rooms" },
    { label: "Kataragama", href: "#kataragama" },
    { label: "Getting here", href: "#visit" },
  ],};

export function whatsappLink(message: string): string | null {
  return site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}` : null;
}

export const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}`;

/** Driving directions from the house to a place nearby. */
export const directionsLink = (place: string): string =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(site.mapQuery)}&destination=${encodeURIComponent(`${place}, Sri Lanka`)}&travelmode=driving`;
