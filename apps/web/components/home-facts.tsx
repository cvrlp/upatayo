import type { HomeResponse } from "@upatayo/api-client";
import { factsOf } from "@upatayo/shared";

const icons = {
  bed: "M3 23V6M3 19h22v4M25 19v-4a4 4 0 0 0-4-4H11v8M7 11.5h.01",
  bath: "M3 14h22v2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM6 14V7a3 3 0 0 1 3-3 3 3 0 0 1 3 3M8 22l-1 2.5M20 22l1 2.5",
  size: "M4 10V4h6M24 18v6h-6M4 4l8 8M24 24l-8-8",
  sofa: "M6 12V9a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3M3 14a2.5 2.5 0 0 1 5 0v3h12v-3a2.5 2.5 0 0 1 5 0v7H3zM6 21v2M22 21v2",
  paw: "M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M10 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M19 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14.5 13c-3 0-6 4-6 6.5 0 3 3.5 1.5 6 1.5s6 1.5 6-1.5c0-2.5-3-6.5-6-6.5z",
  calendar:
    "M8 6h12a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4zM4 12h20M10 3v5M18 3v5",
};

export function HomeFacts({ home }: { home: HomeResponse }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] gap-x-7 gap-y-4.5 text-[1.0625rem]/normal">
      {factsOf(home, new Date()).map(({ icon, text }) => (
        <li key={icon} className="flex items-center gap-3.5">
          <svg
            aria-hidden="true"
            className="w-6.75 flex-none fill-none stroke-black stroke-[1.9]"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 28 28"
          >
            <path d={icons[icon]} />
          </svg>
          {text}
        </li>
      ))}
    </ul>
  );
}
