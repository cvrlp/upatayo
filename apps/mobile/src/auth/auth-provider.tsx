import { loadPerson, type PersonState } from "@upatayo/api-client";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api, login, session } from "@/api";
import { say } from "@/components/messages";
import { forgetPerson } from "@/query-client";

interface Auth {
  person: PersonState | { state: "loading" };
  reload(): Promise<PersonState>;
  signIn(): Promise<boolean>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Auth["person"]>({ state: "loading" });
  const signingIn = useRef<Promise<boolean>>(null);

  const reload = useCallback(async () => {
    setPerson({ state: "loading" });
    const loaded = await loadPerson(api.getMe);
    setPerson(loaded);
    return loaded;
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  function signIn() {
    signingIn.current ??= openLoginWindow().finally(() => {
      signingIn.current = null;
    });
    return signingIn.current;
  }

  async function openLoginWindow() {
    try {
      const tokens = await login.signIn();
      if (!tokens) return false;
      await session.start(tokens);
      forgetPerson();
      const { state } = await reload();
      if (state !== "signed-out") return true;
    } catch {}
    say("Sign-in did not work. Please try again.");
    return false;
  }

  async function signOut() {
    setPerson({ state: "signed-out" });
    forgetPerson();
    await session.end();
  }

  return (
    <AuthContext value={{ person, reload, signIn, signOut }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs an AuthProvider around it");
  return auth;
}
