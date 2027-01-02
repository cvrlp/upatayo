"use client";

import { useSyncExternalStore } from "react";
import { keepWish, takeWish } from "@/lib/wish";
import { say } from "./messages";

let saved: Readonly<Record<string, boolean>> = {};
let signedOut = false;
const listeners = new Set<() => void>();
const sending = new Map<string, Promise<number>>();

export function useSaved(id: string, wasSaved = false): boolean {
  return useSyncExternalStore(
    listen,
    () => saved[id] ?? wasSaved,
    () => wasSaved,
  );
}

export async function startSaved(ids: string[] | null) {
  signedOut = ids === null;
  const known = Object.fromEntries((ids ?? []).map((id) => [id, true]));
  update({ ...known, ...saved });

  const wish = takeWish();
  if (!wish || signedOut) return;
  if ((await changeSaved(wish.id, wish.save)) && wish.save) say("Home saved.");
}

export async function changeSaved(id: string, save: boolean) {
  if (signedOut) return signInFirst(id, save);

  update({ ...saved, [id]: save });
  const sent = Promise.resolve(sending.get(id)).then(() => send(id, save));
  sending.set(id, sent);

  const status = await sent;
  if (sending.get(id) !== sent) return false;
  sending.delete(id);
  if (status === 204) return true;

  update({ ...saved, [id]: !save });
  if (status === 401) return signInFirst(id, save);
  say(problemFor(status, save));
  return false;
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(next: typeof saved) {
  saved = next;
  for (const listener of listeners) listener();
}

async function send(id: string, save: boolean) {
  try {
    const { status } = await fetch(`/api/saved/${id}`, {
      method: save ? "PUT" : "DELETE",
      keepalive: true,
    });
    return status;
  } catch {
    return 0;
  }
}

function signInFirst(id: string, save: boolean) {
  const { pathname, search } = window.location;
  keepWish({ id, save });
  window.location.assign(
    `/auth/login?returnTo=${encodeURIComponent(pathname + search)}`,
  );
  return false;
}

function problemFor(status: number, save: boolean) {
  if (status === 404) return "This home is no longer available.";
  if (status === 409) return "You can save up to 200 homes. Remove one first.";
  return save
    ? "This home could not be saved. Please try again."
    : "This home could not be removed. Please try again.";
}
