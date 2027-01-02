import {
  queryOptions,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/api";
import { useAuth } from "@/auth/auth-provider";
import { say } from "@/components/messages";
import { MINE, statusOf } from "@/query-client";

const savedIds = queryOptions({
  queryKey: [MINE, "saved-ids"],
  queryFn: () => api.getSavedHomeIds(),
});

const savedHomes = queryOptions({
  queryKey: [MINE, "saved-homes"],
  queryFn: () => api.getSavedHomes(),
});

export function useSaved(id: string) {
  const client = useQueryClient();
  const { person, signIn } = useAuth();
  const signedOut = person.state === "signed-out";
  const mutationKey = ["save-home", id];

  const { data: known = false } = useQuery({
    ...savedIds,
    enabled: person.state === "signed-in",
    select: (ids) => ids.includes(id),
  });
  const wanted = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: ({ state }) => state.variables as boolean,
  }).at(-1);
  const saved = wanted ?? (known && !signedOut);

  const { mutateAsync } = useMutation({
    mutationKey,
    scope: { id: mutationKey.join() },
    networkMode: "always",
    mutationFn: (save: boolean) =>
      save ? api.saveHome(id) : api.removeSavedHome(id),
    onSuccess: (_, save) => remember(save),
  });

  async function remember(save: boolean) {
    const { queryKey } = savedIds;
    client.invalidateQueries({ ...savedHomes, refetchType: "none" });
    await client.cancelQueries({ queryKey });
    const ids = client.getQueryData(queryKey);
    if (!ids) return client.prefetchQuery(savedIds);

    const others = ids.filter((other) => other !== id);
    client.setQueryData(queryKey, save ? [id, ...others] : others);
  }

  async function change(save: boolean, success?: string) {
    try {
      await mutateAsync(save);
      if (success) say(success);
    } catch (error) {
      if (statusOf(error) === 401) await signInFirst(save);
      else say(problemFor(statusOf(error), save));
    }
  }

  async function signInFirst(save: boolean) {
    if (await signIn()) await change(save, save ? "Home saved." : undefined);
  }

  return {
    saved,
    toggle: () => (signedOut ? signInFirst(!saved) : change(!saved)),
  };
}

export function useSavedHomes(visible: boolean) {
  const { person } = useAuth();
  const enabled = person.state === "signed-in";
  const ids = useQuery({ ...savedIds, enabled });
  const homes = useQuery({ ...savedHomes, enabled, subscribed: visible });
  const both = [ids, homes];

  return {
    homes: ids.data && homes.data,
    signedOut:
      person.state === "signed-out" ||
      both.some(({ error }) => statusOf(error) === 401),
    cannotConnect: both.some(
      ({ isLoadingError, isPending, isPaused }) =>
        isLoadingError || (isPending && isPaused),
    ),
    refresh: () => Promise.all([ids.refetch(), homes.refetch()]),
  };
}

function problemFor(status: number | undefined, save: boolean) {
  if (status === 404) return "This home is no longer available.";
  if (status === 409) return "You can save up to 200 homes. Remove one first.";
  return save
    ? "This home could not be saved. Please try again."
    : "This home could not be removed. Please try again.";
}
