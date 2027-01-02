import type { AdminHomeResponse } from "@upatayo/api-client";
import { BackLink } from "@upatayo/web-ui";
import { type ReactNode, useId } from "react";
import { changedNames, compareDetails, comparePhotos } from "@/lib/changes";
import { dayLabel, distanceLabel, photosLabel, timeLabel } from "@/lib/labels";
import { rentFactsOf } from "@/lib/rent";
import { Decision } from "./decision";
import { ExactMap } from "./exact-map";
import { FactList } from "./fact-list";
import { ReviewPhotos } from "./review-photos";

interface HomeReviewProps {
  review: AdminHomeResponse;
  mapStyle: string;
}

const states = {
  DRAFT: "The landlord is still working on this home.",
  PUBLISHED: "Renters can find this home.",
  PAUSED: "The landlord paused this home. Renters cannot see it.",
  RENTED: "This home is rented. Renters cannot see it.",
  REMOVED: "Renters can no longer see this home.",
};

const notes = {
  DRAFT: "We sent this home back",
  REMOVED: "We removed this home",
};

export function HomeReview({ review, mapStyle }: HomeReviewProps) {
  const { home, revision, landlordName, submittedAt } = review;
  const { details, terms, photos, status } = home;
  const isWaiting = status === "IN_REVIEW";
  const approved = isWaiting ? review.lastApproved : null;
  const changes = compareDetails(details, home.barangay, approved);
  const photoChanges = comparePhotos(photos, approved);
  const { position } = details;

  return (
    <article className="max-w-330">
      <BackLink href="/reviews">Waiting homes</BackLink>
      <h1 className="mt-3 max-w-[24ch] font-display text-[clamp(1.875rem,4.4vw,3.25rem)]/[1.08] font-bold tracking-[-0.04em] text-balance wrap-anywhere [word-spacing:0.08em]">
        {details.title ?? "Home without a title"}
      </h1>
      <div className="mt-9 grid grid-cols-1 gap-x-[clamp(2.25rem,5vw,5rem)] gap-y-11 lg:grid-cols-[minmax(0,1fr)_24.5rem]">
        <div className="lg:col-start-2 lg:row-start-1">
          <Decision id={home.id} revision={revision} status={status}>
            <p>Offered by {landlordName}.</p>
            {isWaiting ? (
              <>
                {submittedAt && <p>Sent on {timeLabel(submittedAt)}.</p>}
                <p className="font-semibold">
                  {approved
                    ? changedLabel(
                        changedNames(changes, photoChanges),
                        approved.approvedAt,
                      )
                    : "This home is new."}
                </p>
              </>
            ) : (
              <p>{states[status]}</p>
            )}
            {(status === "DRAFT" || status === "REMOVED") && home.adminNote && (
              <div className="rounded-2xl bg-alert-soft px-5 py-4">
                <p className="font-semibold">{notes[status]}</p>
                <p className="mt-1 wrap-anywhere whitespace-pre-line">
                  {home.adminNote}
                </p>
              </div>
            )}
          </Decision>
        </div>
        <div className="grid grid-cols-1 content-start gap-13 lg:row-start-1">
          <Part title="Photos" change={photosLabel(photoChanges)}>
            <ReviewPhotos photos={photos} added={photoChanges.added} />
          </Part>
          <Part title="Home">
            <FactList facts={changes.facts} />
          </Part>
          <Part
            title="Address"
            change={
              changes.pinMoved > 0
                ? `The pin moved ${distanceLabel(changes.pinMoved)}.`
                : ""
            }
          >
            <FactList facts={changes.address} />
            {position && (
              <ExactMap
                key={`${position.latitude},${position.longitude}`}
                {...position}
                styleUrl={mapStyle}
              />
            )}
          </Part>
          <Part title="Rent">
            <FactList facts={rentFactsOf(terms, new Date())} />
          </Part>
        </div>
      </div>
    </article>
  );
}

function changedLabel(names: string[], approvedAt: string) {
  const since = `since ${dayLabel(approvedAt)}`;
  return names.length > 0
    ? `Changed ${since}: ${names.join(", ")}.`
    : `Nothing changed ${since}.`;
}

interface PartProps {
  title: string;
  change?: string;
  children: ReactNode;
}

function Part({ title, change, children }: PartProps) {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <h2
        className="font-display text-[1.5625rem]/[1.2] font-bold tracking-[-0.025em]"
        id={id}
      >
        {title}
      </h2>
      {change && <p className="mt-2 font-semibold text-accent">{change}</p>}
      <div className="mt-5 grid grid-cols-1 gap-6">{children}</div>
    </section>
  );
}
