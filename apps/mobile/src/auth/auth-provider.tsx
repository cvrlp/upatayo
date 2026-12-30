import { loadPerson, type PersonState } from "@upatayo/api-client";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, login, session } from "@/api";

interface Auth {
  person: PersonState | { state: "loading" };
  signInFailed: boolean;
  reload(): Promise<PersonState>;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Auth["person"]>({ state: "loading" });
  const [signInFailed, setSignInFailed] = useState(false);

  const reload = useCallback(async () => {
    setPerson({ state: "loading" });
    const loaded = await loadPerson(api.getMe);
    setPerson(loaded);
    return loaded;
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  async function signIn() {
    setSignInFailed(false);
    try {
      const tokens = await login.signIn();
      if (!tokens) return;
      await session.start(tokens);
      const { state } = await reload();
      setSignInFailed(state === "signed-out");
    } catch {
      setSignInFailed(true);
    }
  }

  async function signOut() {
    setPerson({ state: "signed-out" });
    await session.end();
  }

  return (
    <AuthContext value={{ person, signInFailed, reload, signIn, signOut }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs an AuthProvider around it");
  return auth;
}
