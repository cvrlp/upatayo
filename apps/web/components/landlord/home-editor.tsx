"use client";

import type { LandlordHomeResponse } from "@upatayo/api-client";
import { useRef } from "react";
import { changeHome, type HomeChange } from "@/app/landlord/actions";
import { wasApproved } from "@/lib/home-changes";
import { HomeForm } from "./home-form";
import { HomeStatus } from "./home-status";
import { RemoveHome } from "./remove-home";
import { useQuestion } from "./use-question";

interface HomeEditorProps {
  home: LandlordHomeResponse;
  mapStyle: string;
}

export function HomeEditor({ home, mapStyle }: HomeEditorProps) {
  const status = useRef<HTMLElement>(null);
  const { ask, dialog } = useQuestion({
    title: "Change this home?",
    text: `${
      home.status === "PUBLISHED"
        ? "This hides your home until we approve it again."
        : "Renters can see your home again after we approve it."
    } Send it for approval when you have changed everything.`,
    yes: "Continue",
    no: "Go back",
  });

  async function change(change: HomeChange) {
    const problem = await changeHome(home.id, change);
    if (!problem) status.current?.focus();
    return problem;
  }

  const statusOfHome = (
    <HomeStatus ref={status} home={home} onChange={change} />
  );
  if (home.status === "REMOVED") return statusOfHome;

  return (
    <>
      {statusOfHome}
      <HomeForm
        home={home}
        mapStyle={mapStyle}
        mayChange={async () => !wasApproved(home.status) || ask()}
        onSend={() => change("send")}
      />
      <RemoveHome id={home.id} />
      {dialog}
    </>
  );
}
