export function setting(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(`The setting ${name} is missing. See .env.example.`);
  return value;
}
