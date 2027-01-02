import type { AdminHomeResponse } from "@upatayo/api-client";
import { changedNames, compareDetails, comparePhotos } from "@/lib/changes";
import { dayLabel, distanceLabel, photosLabel } from "@/lib/labels";
import { rentFactsOf } from "@/lib/rent";
import { ExactMap } from "./exact-map";
import { FactList } from "./fact-list";
import { FileList } from "./file-list";
import { HomeDecision } from "./home-decision";
import { Part, ReviewPage } from "./review-page";
import { ReviewPhotos } from "./review-photos";

interface HomeReviewProps {
  review: AdminHomeResponse;
  mapStyle: string;
}

export function HomeReview({ review, mapStyle }: HomeReviewProps) {
  const { home } = review;
  const { details, terms, photos, proof } = home;
  const isWaiting = home.status === "IN_REVIEW";
  const approved = isWaiting ? review.lastApproved : null;
  const changes = compareDetails(details, home.barangay, approved);
  const photoChanges = comparePhotos(photos, approved);
  const { position } = details;

  return (
    <ReviewPage
      back={{ href: "/reviews", label: "Waiting homes" }}
      title={details.title ?? "Home without a title"}
      decision={
        <HomeDecision
          review={review}
          changes={
            approved
              ? changedLabel(
                  changedNames(changes, photoChanges),
                  approved.approvedAt,
                )
              : "This home is new."
          }
        />
      }
    >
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
      <Part title="Proof">
        <FileList
          files={proof}
          address={`/api/files/homes/${home.id}`}
          empty={
            approved
              ? "There are no files. We approved this address before."
              : "There are no files."
          }
        />
      </Part>
      <Part title="Rent">
        <FactList facts={rentFactsOf(terms, new Date())} />
      </Part>
    </ReviewPage>
  );
}

function changedLabel(names: string[], approvedAt: string) {
  const since = `since ${dayLabel(approvedAt)}`;
  return names.length > 0
    ? `Changed ${since}: ${names.join(", ")}.`
    : `Nothing changed ${since}.`;
}
