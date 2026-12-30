/** Turns the visitor's answers into one clear message for the owner. */
export type GroupType = "a family" | "a group of friends" | "a couple" | "a group of pilgrims";
export type Reason = "the temple" | "a quiet break" | "Yala" | "a family get together";

export interface Enquiry {
  group: GroupType;
  people: number;
  /** yyyy-mm-dd, or empty when the visitor has not picked a date. */
  date: string;
  nights: number;
  reason: Reason;
  name: string;
}

export const MAX_PEOPLE = 40;
export const MAX_NIGHTS = 30;

export const clampCount = (value: number, max: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(1, Math.round(value))) : 1;

export const nightsText = (nights: number): string => `${nights} ${nights === 1 ? "night" : "nights"}`;

/** "a family of 6". Two people who are a couple are just "a couple". */
export function groupText(group: GroupType, people: number): string {
  const count = clampCount(people, MAX_PEOPLE);
  return group === "a couple" && count === 2 ? group : `${group} of ${count}`;
}

export function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

export function enquiryMessage(e: Enquiry): string {
  const stay = nightsText(clampCount(e.nights, MAX_NIGHTS));
  const when = formatDate(e.date);
  const name = e.name.trim();
  return [
    "Ayubowan Lakvila Resort,",
    "",
    `We are ${groupText(e.group, e.people)}.`,
    when ? `We would like to arrive on ${when} and stay ${stay}.` : `We would like to stay ${stay}. Our date is not fixed yet.`,
    `We are coming for ${e.reason}.`,
    "",
    "Is the house free, and what would it cost?",
    ...(name ? ["", "Thank you,", name] : []),
  ].join("\n");
}

export const emailLink = (to: string, message: string): string =>
  `mailto:${to}?subject=${encodeURIComponent("Stay at Lakvila Resort, Kataragama")}&body=${encodeURIComponent(message.replace(/\n/g, "\r\n"))}`;
