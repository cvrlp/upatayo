export const settings = {
  backendUrl: setting(
    "EXPO_PUBLIC_BACKEND_URL",
    process.env.EXPO_PUBLIC_BACKEND_URL,
  ),
  loginIssuer: setting(
    "EXPO_PUBLIC_LOGIN_ISSUER",
    process.env.EXPO_PUBLIC_LOGIN_ISSUER,
  ),
};

function setting(name: string, value: string | undefined): string {
  if (!value)
    throw new Error(`The setting ${name} is missing. See .env.example.`);
  return value;
}
