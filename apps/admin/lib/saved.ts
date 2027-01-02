import { problemOf } from "@upatayo/api-client";
import { refresh } from "next/cache";

export async function saved(save: () => Promise<unknown>) {
  const problem = await problemOf(save);
  if (!problem) refresh();
  return problem;
}
