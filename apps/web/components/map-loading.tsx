import { PlacePickerShape } from "./homes-loading";
import { PageFrame } from "./page-frame";
import { budgetTrack, homeGridBesideMap, mapFrame, photoFrame } from "./shapes";

const cards = ["a", "b", "c", "d"];

export function MapLoading() {
  return (
    <PageFrame search={<PlacePickerShape />} layout="map">
      <div className="max-lg:hidden" aria-hidden>
        <div className="h-[clamp(2rem,2.75vw,3.25rem)]" />
        <div className={`mb-29 ${budgetTrack}`}>
          <div className="absolute inset-x-0 top-10 h-1 rounded-xs bg-line" />
        </div>
        <div className={homeGridBesideMap}>
          {cards.map((card) => (
            <div key={card} className="pb-22">
              <div className={photoFrame} />
            </div>
          ))}
        </div>
      </div>
      <div className="h-23.5 lg:hidden" aria-hidden />
      <div className={mapFrame} aria-hidden />
    </PageFrame>
  );
}
