const HERE = "https://upatayo.invalid";

export function safeReturnTo(value: string | null): string {
  if (!value?.startsWith("/")) return "/";

  const url = URL.parse(value, HERE);
  if (url?.origin !== HERE || url.pathname.startsWith("//")) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}
