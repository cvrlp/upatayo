import type { AdminLandlordResponse } from "@upatayo/api-client";
import { dayLabel } from "@/lib/labels";
import { landlordKinds } from "@/lib/landlords";
import { FactList } from "./fact-list";
import { FileList } from "./file-list";
import { LandlordDecision } from "./landlord-decision";
import { Part, ReviewPage } from "./review-page";

interface LandlordReviewProps {
  landlord: AdminLandlordResponse;
  homeId: string | null;
}

export function LandlordReview({ landlord, homeId }: LandlordReviewProps) {
  const { id, name, kind, ownerEmails, createdAt, verification } = landlord;

  return (
    <ReviewPage
      back={{ href: "/landlords", label: "Waiting landlords" }}
      title={name}
      decision={<LandlordDecision landlord={landlord} homeId={homeId} />}
    >
      <Part title="ID">
        <FileList
          files={verification.documents}
          address={`/api/files/landlords/${id}`}
          empty="There are no files."
        />
      </Part>
      <Part title="Account">
        <FactList
          facts={[
            { label: "Type", value: landlordKinds[kind] },
            {
              label: ownerEmails.length > 1 ? "Owners" : "Owner",
              value: ownerEmails.join("\n") || null,
            },
            { label: "Since", value: dayLabel(createdAt) },
          ]}
        />
      </Part>
    </ReviewPage>
  );
}
