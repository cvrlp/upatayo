import { movingDates } from "./moving-dates";

it("offers the first day of the next six months", () => {
  const dates = movingDates(new Date("2026-11-20T12:00:00+08:00"));

  expect(dates.map(({ date }) => date)).toEqual([
    "2026-12-01",
    "2027-01-01",
    "2027-02-01",
    "2027-03-01",
    "2027-04-01",
    "2027-05-01",
  ]);
  expect(dates[1]).toMatchObject({
    label: "Jan 1",
    fullLabel: "January 1, 2027",
  });
});

it("changes the month at midnight in Manila", () => {
  const dates = movingDates(new Date("2027-02-01T00:01:00+08:00"));

  expect(dates[0]?.date).toBe("2027-03-01");
});
