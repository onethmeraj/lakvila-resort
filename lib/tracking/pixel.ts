"use client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

export function newEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Fires one event to every tracker that is switched on.
 * Pass the same eventId to the server event so Meta removes the duplicate.
 */
export function track(event: string, params: Record<string, unknown> = {}, eventId?: string): void {
  if (typeof window === "undefined") return;
  try {
    window.fbq?.("track", event, params, eventId ? { eventID: eventId } : undefined);
    window.gtag?.("event", toGaName(event), params);
  } catch {
    // Tracking must never break the page.
  }
}

function toGaName(event: string): string {
  const map: Record<string, string> = {
    Lead: "generate_lead",
    ViewContent: "view_item",
    AddToCart: "add_to_cart",
    InitiateCheckout: "begin_checkout",
    Purchase: "purchase",
    Contact: "contact",
  };
  return map[event] ?? event;
}
