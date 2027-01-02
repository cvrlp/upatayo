const MONTHS = 6;

const dayInManila = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
});
const shortDate = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function movingDates(now: Date) {
  const [year = 0, month = 0] = dayInManila.format(now).split("-").map(Number);

  return Array.from({ length: MONTHS }, (_, index) => {
    const first = new Date(Date.UTC(year, month + index, 1));
    return {
      date: first.toISOString().slice(0, 10),
      label: shortDate.format(first),
      fullLabel: longDate.format(first),
    };
  });
}
