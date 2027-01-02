import { api } from "./api";
import { open } from "./open";

export function openReviews(after?: string) {
  const address = after ? `/reviews?after=${after}` : "/reviews";
  return open(address, () => api().getHomeReviews(after));
}

export function openHome(id: string) {
  return open(`/homes/${id}`, () => api().getHomeForAdmin(id));
}
