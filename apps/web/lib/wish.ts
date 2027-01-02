interface Wish {
  id: string;
  save: boolean;
}

const KEY = "save-after-sign-in";
const VALID_FOR_MS = 10 * 60 * 1000;

export function keepWish(wish: Wish) {
  const until = Date.now() + VALID_FOR_MS;
  sessionStorage.setItem(KEY, JSON.stringify({ ...wish, until }));
}

export function takeWish(): Wish | null {
  const kept = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  if (!kept) return null;

  const { until, ...wish } = JSON.parse(kept);
  return until > Date.now() ? wish : null;
}
