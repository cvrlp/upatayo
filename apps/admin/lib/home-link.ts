const HOME_ID = /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/i;

export function homeIn(link: string) {
  return link.match(HOME_ID)?.[0].toLowerCase() ?? null;
}
