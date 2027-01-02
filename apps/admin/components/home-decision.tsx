import type { AdminHomeResponse } from "@upatayo/api-client";
import { StateLabel } from "@upatayo/web-ui";
import Link from "next/link";
import { approveHome, removeHome, returnHome } from "@/app/homes/actions";
import { timeLabel } from "@/lib/labels";
import { Decision } from "./decision";
import { Note } from "./review-page";

interface HomeDecisionProps {
  review: AdminHomeResponse;
  changes: string;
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

const identities = {
  NOT_SENT: "You cannot approve this home until this landlord sends us an ID.",
  WAITING: "Approve the ID of this landlord before you approve this home.",
  VERIFIED: "We approved the ID of this landlord.",
  RETURNED:
    "We sent the ID of this landlord back. You cannot approve this home until they send another one.",
};

export function HomeDecision({ review, changes }: HomeDecisionProps) {
  const { home, revision, landlordName, landlordVerification } = review;
  const { id, status, adminNote, landlordAccountId } = home;
  const isWaiting = status === "IN_REVIEW";
  const isVerified = landlordVerification === "VERIFIED";
  const landlord = `/landlords/${landlordAccountId}?home=${id}`;

  return (
    <Decision
      label={<StateLabel status={status} />}
      approve={
        isWaiting && isVerified
          ? approveHome.bind(null, id, revision)
          : undefined
      }
      next={nextStep()}
      refusals={[
        {
          action: "Send back",
          title: "Send this home back?",
          text: "The landlord can change it and send it again.",
          question: "What should they change?",
          isPossible: isWaiting,
          send: returnHome.bind(null, id, revision),
        },
        {
          action: "Remove",
          title: "Remove this home?",
          text: "Renters can no longer see it, and the landlord can no longer change it. You cannot undo this.",
          question: "What is wrong with it?",
          isPossible: status !== "REMOVED",
          isFinal: true,
          send: removeHome.bind(null, id),
        },
      ]}
    >
      <p>
        Offered by{" "}
        <Link className="font-semibold underline" href={landlord}>
          {landlordName}
        </Link>
        .
      </p>
      {isWaiting ? (
        <>
          {review.submittedAt && (
            <p>Sent on {timeLabel(review.submittedAt)}.</p>
          )}
          <p className="font-semibold">{changes}</p>
          <p>{identities[landlordVerification]}</p>
        </>
      ) : (
        <p>{states[status]}</p>
      )}
      {(status === "DRAFT" || status === "REMOVED") && adminNote && (
        <Note title={notes[status]}>{adminNote}</Note>
      )}
    </Decision>
  );

  function nextStep() {
    if (!isWaiting) return { href: "/reviews", label: "See waiting homes" };
    if (landlordVerification !== "WAITING") return;
    return { href: landlord, label: "Check this landlord", isMain: true };
  }
}
