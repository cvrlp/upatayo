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
