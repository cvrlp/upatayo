const LOGIN_WINDOW_RETURNS = "upatayo://signed-in";

interface SystemPath {
  path: string;
  initial: boolean;
}

export function redirectSystemPath({ path, initial }: SystemPath) {
  if (!path.startsWith(LOGIN_WINDOW_RETURNS)) return path;
  return initial ? "/account" : null;
}
