import { quietButton } from "./buttons";

export function SignOutButton() {
  return (
    <form action="/auth/logout" method="post">
      <button className={quietButton} type="submit">
        Sign out
      </button>
    </form>
  );
}
