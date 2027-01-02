import { peso } from "./money";

const dayInManila = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
});
const longDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function moveInLabel(availableFrom: string, now: Date): string {
  if (availableFrom <= dayInManila.format(now)) return "Available now";
  return `Available from ${longDate.format(new Date(availableFrom))}`;
}

export function beforeMovingIn({
  rentCentavos,
  depositMonths,
  advanceMonths,
}: {
  rentCentavos: number;
  depositMonths: number;
  advanceMonths: number;
}) {
  const deposit = depositMonths
    ? `You pay a deposit of ${peso(rentCentavos * depositMonths)}, which is ${monthsLabel(depositMonths)} of rent. The landlord returns it when you move out, minus any unpaid bills or damage.`
    : "You pay no deposit.";
  const advance = advanceMonths
    ? `You also pay ${monthsLabel(advanceMonths)} of rent in advance: ${peso(rentCentavos * advanceMonths)}, plus the service fee if you pay online.`
    : "You pay no rent in advance.";
  return `${deposit}\n${advance}`;
}

export function monthsLabel(count: number) {
  return count === 1 ? "1 month" : `${count} months`;
}
