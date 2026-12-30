import type { Place } from "@/lib/content";

/** Small drawings for the map, in the same dark outline and warm fill as the two hosts. */
const drawings: Record<Place["icon"], React.ReactNode> = {
  stupa: (
    <>
      <path d="M24 4v9" /><path d="M20.5 13h7l1.5 6h-10z" className="warm" />
      <path d="M9 36c0-11 6-17 15-17s15 6 15 17z" className="pale" /><path d="M5 36h38v6H5z" className="warm" />
    </>
  ),
  gate: (
    <>
      <path d="M8 42V22h32v20h-9V34a7 7 0 0 0-14 0v8z" className="pale" /><path d="M5 22c6-1 8-5 9-9h20c1 4 3 8 9 9z" className="warm" />
      <path d="M17 13c1-4 4-5 7-9 3 4 6 5 7 9z" className="hot" />
    </>
  ),
  hill: (
    <>
      <path d="M3 42c7-3 10-18 21-18s14 15 21 18z" className="leaf" /><path d="M24 24V12" /><path d="M24 3c4 4 5 7 0 11-5-4-4-7 0-11z" className="warm" />
    </>
  ),
  river: (
    <>
      <path d="M14 26V15h20v11z" className="pale" /><path d="M10 15 24 5l14 10z" className="hot" /><path d="M21 26v-6h6v6" />
      <path d="M4 32c5-4 8 3 13 0s8-3 13 0 9 3 14 0" className="line" /><path d="M4 40c5-4 8 3 13 0s8-3 13 0 9 3 14 0" className="line" />
    </>
  ),
  tree: (
    <>
      <path d="M24 42V24M24 32l7-6" /><path d="M7 21c0-6 5-8 8-8 1-5 5-8 10-8 6 0 9 4 10 8 4 0 7 3 7 7 0 5-4 7-8 7H14c-4 0-7-2-7-6z" className="leaf" /><path d="M12 42h24" />
    </>
  ),
  rock: (
    <>
      <path d="M3 42c2-9 5-15 12-17 5-1 8 3 12 2 9-2 15 6 18 15z" className="earth" /><path d="M11 25c0-6 3-9 7-9s7 3 7 9z" className="pale" /><path d="M18 16V8" />
    </>
  ),
};

export function PlaceIcon({ name }: { name: Place["icon"] }) {
  return (
    <svg viewBox="0 0 48 48" className="place-icon" aria-hidden="true">{drawings[name]}</svg>
  );
}
