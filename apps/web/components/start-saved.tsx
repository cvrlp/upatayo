"use client";

import { useEffect } from "react";
import { startSaved } from "./saved-store";

export function StartSaved({ ids }: { ids: Promise<string[] | null> }) {
  useEffect(() => {
    ids.then(startSaved);
  }, [ids]);

  return null;
}
