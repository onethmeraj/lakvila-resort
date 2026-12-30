import type { GroupType } from "@/lib/booking";

const SOLE = "M31 4C45 3 54 16 53 35 52 54 45 64 46 84 47 108 45 135 29 136 13 136 11 110 13 86 15 66 7 56 7 37 7 18 17 5 31 4Z";
const colours: [string, string][] = [["#2c6e64", "#fbe5b6"], ["#f38218", "#571217"], ["#f8b735", "#571217"], ["#8d2f24", "#f8b735"], ["#a9cdbf", "#571217"], ["#1d4b44", "#f38218"]];
const tilt = [-5, 3, -2, 6, -4, 2, 5, -3];

/** One pair of rubber slippers for each person, left by the door. */
export function Slippers({ group, people }: { group: GroupType; people: number }) {
  // Families bring children, so some of the pairs are small.
  const isSmall = (i: number) => group === "a family" && i > 1 && i % 3 !== 2;
  const size = people <= 8 ? 1 : people <= 16 ? 0.76 : people <= 26 ? 0.6 : 0.48;
  return (
    <div className="slippers" style={{ "--size": size } as React.CSSProperties} aria-hidden="true">
      {Array.from({ length: people }, (_, i) => {
        const [sole, strap] = colours[(i * 5 + (group === "a group of friends" ? 1 : 0)) % colours.length];
        return (
          <span key={i} className="pair" data-small={isSmall(i)} style={{ rotate: `${tilt[i % tilt.length]}deg`, animationDelay: `${Math.min(i, 11) * 45}ms` }}>
            {["left", "right"].map((side) => (
              <svg key={side} viewBox="0 0 60 140" className={side}>
                <path d={SOLE} fill={sole} stroke="#571217" strokeWidth="3.4" />
                <path d="M30 32C20 42 12 52 11 70M30 32c9 9 16 20 17 38" fill="none" stroke="#571217" strokeWidth="12" strokeLinecap="round" />
                <path d="M30 32C20 42 12 52 11 70M30 32c9 9 16 20 17 38" fill="none" stroke={strap} strokeWidth="6.4" strokeLinecap="round" />
              </svg>
            ))}
          </span>
        );
      })}
    </div>
  );
}
