import { describe, expect, it } from "vitest";
import { clampCount, emailLink, enquiryMessage, formatDate, type Enquiry } from "@/lib/booking";

const base: Enquiry = { group: "a family", people: 6, date: "2027-01-15", nights: 2, reason: "the temple", name: "" };

describe("booking message", () => {
  it("says who, when, how long and why", () => {
    const text = enquiryMessage(base);
    expect(text).toContain("We are a family of 6.");
    expect(text).toContain("Friday, 15 January 2027");
    expect(text).toContain("stay 2 nights");
    expect(text).toContain("We are coming for the temple.");
  });
  it("uses the singular for one night and copes with no date", () => {
    const text = enquiryMessage({ ...base, nights: 1, date: "" });
    expect(text).toContain("stay 1 night.");
    expect(text).toContain("not fixed yet");
  });
  it("signs with a name only when there is one, and does not count a couple", () => {
    expect(enquiryMessage({ ...base, name: " Nimal " }).endsWith("Thank you,\nNimal")).toBe(true);
    expect(enquiryMessage(base)).not.toContain("Thank you");
    expect(enquiryMessage({ ...base, group: "a couple", people: 2 })).toContain("We are a couple.");
  });
  it("refuses impossible counts and dates", () => {
    expect(clampCount(-4, 40)).toBe(1);
    expect(clampCount(500, 40)).toBe(40);
    expect(clampCount(Number.NaN, 40)).toBe(1);
    expect(formatDate("nonsense")).toBe("");
  });
  it("keeps line breaks and symbols safe in the email link", () => {
    const link = emailLink("a@b.lk", "One & two\nThree");
    expect(link.startsWith("mailto:a@b.lk?subject=")).toBe(true);
    expect(link).toContain("One%20%26%20two%0D%0AThree");
  });
});
