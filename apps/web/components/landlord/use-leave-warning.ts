import { useEffect, useEffectEvent } from "react";

export function useLeaveWarning(losesSomething: () => boolean) {
  const check = useEffectEvent(losesSomething);

  useEffect(() => {
    const askFirst = (event: BeforeUnloadEvent) => {
      if (check()) event.preventDefault();
    };
    window.addEventListener("beforeunload", askFirst);
    return () => window.removeEventListener("beforeunload", askFirst);
  }, []);
}
