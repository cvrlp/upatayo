import type { HomeResponse } from "@upatayo/api-client";
import { peso } from "@upatayo/shared";
import type { ReactNode } from "react";
import { AreaMap } from "./area-map";
import { HomeFacts } from "./home-facts";
import { MonthlyCost } from "./monthly-cost";
import { PhotoGallery } from "./photo-gallery";
import { SaveButton } from "./save-button";
import { homeColumns } from "./shapes";

interface HomeDetailsProps {
  home: HomeResponse;
  mapStyle: string;
}

export function HomeDetails({ home, mapStyle }: HomeDetailsProps) {
  return (
    <article className="relative">
      <SaveButton id={home.id} />
      <PhotoGallery title={home.title} photos={home.photos} />
      <div className={homeColumns}>
        <div>
          <h1 className="font-display text-[clamp(2rem,3.7vw,3.25rem)]/[1.06] font-bold tracking-[-0.035em] text-balance wrap-break-word [word-spacing:0.06em]">
            {home.title}
          </h1>
          <p className="mt-2.5 text-lg/normal text-quiet">{home.spot}</p>
          <p className="text-lg/normal text-quiet">
            Offered by {home.landlordName}
          </p>
        </div>
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <MonthlyCost
            rent={home.rentCentavos}
            serviceFee={home.serviceFeeCentavos}
            total={home.monthlyTotalCentavos}
          />
        </aside>
        <div className="grid grid-cols-1 gap-11">
          <HomeFacts home={home} />
          <Part title="About this home">{home.description}</Part>
          {home.houseRules && (
            <Part title="House rules">{home.houseRules}</Part>
          )}
          <Part title="Before you move in">{beforeMovingIn(home)}</Part>
          <div>
            <Part title="Where it is">
              This home is in {home.spot}, somewhere inside the circle. You get
              the exact address once the landlord confirms your viewing.
            </Part>
            <AreaMap
              latitude={home.approximateLatitude}
              longitude={home.approximateLongitude}
              styleUrl={mapStyle}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 font-display text-[1.5625rem]/[1.2] font-bold tracking-[-0.025em] [word-spacing:0.07em]">
        {title}
      </h2>
      <p className="max-w-[62ch] text-[1.0625rem]/[1.65] wrap-break-word whitespace-pre-line">
        {children}
      </p>
    </section>
  );
}

function beforeMovingIn({
  rentCentavos,
  depositMonths,
  advanceMonths,
}: HomeResponse) {
  const deposit = depositMonths
    ? `You pay a deposit of ${peso(rentCentavos * depositMonths)}, which is ${months(depositMonths)} of rent. The landlord returns it when you move out, minus any unpaid bills or damage.`
    : "You pay no deposit.";
  const advance = advanceMonths
    ? `You also pay ${months(advanceMonths)} of rent in advance: ${peso(rentCentavos * advanceMonths)}, plus the service fee if you pay online.`
    : "You pay no rent in advance.";
  return `${deposit}\n${advance}`;
}

function months(count: number) {
  return count === 1 ? "1 month" : `${count} months`;
}
