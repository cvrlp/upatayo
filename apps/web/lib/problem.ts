import { ApiError } from "@upatayo/api-client";

export interface Problem {
  message?: string;
  errors?: Record<string, string>;
}

export async function problemOf(
  save: () => Promise<unknown>,
): Promise<Problem | null> {
  try {
    await save();
    return null;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return error.errors
      ? { errors: byField(error.errors) }
      : { message: messageFor(error.status) };
  }
}

export function joined(problems: (Problem | null)[]): Problem | null {
  const found = problems.filter((problem) => problem !== null);
  if (found.length === 0) return null;
  return {
    message: found.find(({ message }) => message)?.message,
    errors: Object.assign({}, ...found.map(({ errors }) => errors)),
  };
}

function byField(errors: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(errors).map(([path, message]) => [
      path.replace(/\..*$/, ""),
      message,
    ]),
  );
}

export function messageFor(status: number) {
  if (status === 401) {
    return "You are signed out. Sign in again in another tab, then try again.";
  }
  if (status === 404 || status === 409) {
    return "This home has changed. Reload the page to see it.";
  }
  return "This could not be saved. Please try again.";
}
