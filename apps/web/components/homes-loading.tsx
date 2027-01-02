import { PageFrame } from "./page-frame";
import { budgetTitle, budgetTrack, homeGrid, photoFrame } from "./shapes";

const cards = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function HomesLoading() {
  return (
    <PageFrame search={<PlacePickerShape />} tab="homes">
      <div aria-hidden>
        <div className={`h-[2em] min-[98.25rem]:h-[1em] ${budgetTitle}`} />
        <div className={`mb-29 ${budgetTrack}`}>
          <div className="absolute inset-x-0 top-10 h-1 rounded-xs bg-line" />
        </div>
        <GridLoading />
      </div>
    </PageFrame>
  );
}

export function GridLoading() {
  return (
    <div className={homeGrid} aria-hidden>
      {cards.map((card) => (
        <div key={card} className="pb-22">
          <div className={photoFrame} />
        </div>
      ))}
    </div>
  );
}

export function PlacePickerShape() {
  return (
    <div className="h-15 rounded-full shadow-[0_6px_20px_rgb(0_0_0/0.07)] ring-1 ring-line md:min-w-82" />
  );
}
