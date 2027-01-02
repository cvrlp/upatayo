interface IconProps {
  className: string;
}

export function HeartIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M12 20.5C7 17 2.5 13.2 2.5 8.6A5.1 5.1 0 0 1 7.6 3.5c1.8 0 3.4.9 4.4 2.4 1-1.5 2.6-2.4 4.4-2.4a5.1 5.1 0 0 1 5.1 5.1c0 4.6-4.5 8.4-9.5 11.9Z" />
    </svg>
  );
}

export function HouseIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M3.5 10.5 12 3.5l8.5 7v10h-6v-6h-5v6h-6Z" />
    </svg>
  );
}

export function PersonIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20.5c.4-3.6 3.8-6 8-6s7.6 2.4 8 6Z" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-7 fill-none stroke-black stroke-2"
      strokeLinecap="round"
      viewBox="0 0 24 24"
    >
      <path d="M12 4v16M4 12h16" />
    </svg>
  );
}

export function PictureIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-6 fill-none stroke-black stroke-[1.6]"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="m4 17 5-4 3.5 2.5 3.5-3.5 4.5 4" />
    </svg>
  );
}

export function PdfIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-6 fill-none stroke-black stroke-[1.6]"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M13.5 3.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-10Z" />
      <path d="M13.5 3.5v5h5M9 13h6M9 16.5h4" />
    </svg>
  );
}

export function IdIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-6 flex-none fill-none stroke-black stroke-[1.6]"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <circle cx="8.5" cy="10.5" r="1.9" />
      <path d="M5.5 15.8c.3-1.6 1.5-2.5 3-2.5s2.7.9 3 2.5M14.5 10h4M14.5 14h4" />
    </svg>
  );
}

export function MoreIcon() {
  return (
    <svg aria-hidden="true" className="w-4.5 fill-black" viewBox="0 0 20 20">
      <circle cx="4" cy="10" r="1.8" />
      <circle cx="10" cy="10" r="1.8" />
      <circle cx="16" cy="10" r="1.8" />
    </svg>
  );
}
