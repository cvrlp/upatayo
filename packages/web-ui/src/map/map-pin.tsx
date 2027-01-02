export function MapPin({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`w-11 fill-accent stroke-white stroke-2 drop-shadow-[0_3px_5px_rgb(0_0_0/0.35)] ${className}`}
      viewBox="0 0 44 54"
    >
      <path d="M22 53C17 44 4 34 4 20a18 18 0 0 1 36 0c0 14-13 24-18 33Z" />
      <circle className="fill-white" cx="22" cy="20" r="6.5" />
    </svg>
  );
}
