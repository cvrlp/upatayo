import { Progress } from "@base-ui/react/progress";

interface UploadProgressProps {
  name: string;
  progress: number;
  className: string;
  trackClassName: string;
}

export function UploadProgress({
  name,
  progress,
  className,
  trackClassName,
}: UploadProgressProps) {
  return (
    <Progress.Root
      className={className}
      value={Math.round(progress * 100)}
      aria-label={`Adding ${name}`}
    >
      <Progress.Track
        className={`h-1.5 overflow-hidden rounded-full ${trackClassName}`}
      >
        <Progress.Indicator className="h-full rounded-full bg-accent transition-[width]" />
      </Progress.Track>
    </Progress.Root>
  );
}
