import type { AdminLandlordResponse } from "@upatayo/api-client";
import { IdentityLabel } from "@upatayo/web-ui";
import { approveLandlord, returnLandlord } from "@/app/landlords/actions";
import { timeLabel } from "@/lib/labels";
import { Decision } from "./decision";
import { Note } from "./review-page";

interface LandlordDecisionProps {
  landlord: AdminLandlordResponse;
  homeId: string | null;
}

const states = {
  NOT_SENT: "This landlord has not sent us an ID yet.",
  WAITING: "Check that the ID is real, easy to read and not expired.",
  VERIFIED: "You can approve homes of this landlord.",
  RETURNED:
    "You cannot approve homes of this landlord until they send another ID.",
};

export function LandlordDecision({ landlord, homeId }: LandlordDecisionProps) {
  const { id, verification } = landlord;
  const { status, revision, reason, sentAt } = verification;
  const isWaiting = status === "WAITING";
  const sendBack = returnLandlord.bind(null, id, revision);

  return (
    <Decision
      label={<IdentityLabel status={status} />}
      approve={isWaiting ? approveLandlord.bind(null, id, revision) : undefined}
      next={nextStep()}
      refusals={[
        {
          action: "Send back",
          title: "Send this ID back?",
          text: "The landlord can change the files and send them again.",
          question: "What should they change?",
          isPossible: isWaiting,
          send: sendBack,
        },
        {
          action: "Take back approval",
          title: "Take back this approval?",
          text: "The landlord has to send another ID before you can approve a home again. Homes that are live stay live.",
          question: "What is wrong with the ID?",
          isPossible: status === "VERIFIED",
          send: sendBack,
        },
      ]}
    >
      {sentAt && <p>Sent on {timeLabel(sentAt)}.</p>}
      <p>{states[status]}</p>
      {reason && <Note title="We sent this ID back">{reason}</Note>}
    </Decision>
  );

  function nextStep() {
    if (isWaiting) return;
    return homeId
      ? { href: `/homes/${homeId}`, label: "Back to the home", isMain: true }
      : { href: "/landlords", label: "See waiting landlords" };
  }
}
