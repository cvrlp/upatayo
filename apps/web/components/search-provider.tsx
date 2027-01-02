"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { addressOf, type Search, type SearchPath } from "@/lib/search";

const PAUSE_AFTER_SLIDING = 150;

interface SearchControls {
  search: Search;
  loading: boolean;
  change: (changes: Partial<Search>) => void;
  slideTo: (budget: number) => void;
}

const SearchContext = createContext<SearchControls | null>(null);

interface SearchProviderProps {
  current: Search;
  path: SearchPath;
  children: ReactNode;
}

export function SearchProvider({
  current,
  path,
  children,
}: SearchProviderProps) {
  const router = useRouter();
  const [wanted, setWanted] = useState<Search | null>(null);
  const [loading, startTransition] = useTransition();
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const waiting = useRef<() => void>(undefined);
  const search = wanted ?? current;

  useLayoutEffect(() => {
    const showNow = () => waiting.current?.();
    document.addEventListener("click", showNow, { capture: true });

    return () => {
      document.removeEventListener("click", showNow, { capture: true });
      stopWaiting();
      setWanted(null);
    };
  }, []);

  function stopWaiting() {
    clearTimeout(pause.current);
    waiting.current = undefined;
  }

  function change(changes: Partial<Search>) {
    const next = want(changes);
    const scroll = next.place !== search.place || next.area !== search.area;
    startTransition(() => {
      setWanted(null);
      router.push(addressOf(next, path), { scroll });
    });
  }

  function slideTo(budget: number) {
    const next = want({ budget });
    const show = () => {
      stopWaiting();
      startTransition(() => {
        setWanted(null);
        router.replace(addressOf(next, path), { scroll: false });
      });
    };
    waiting.current = show;
    pause.current = setTimeout(show, PAUSE_AFTER_SLIDING);
  }

  function want(changes: Partial<Search>): Search {
    stopWaiting();
    const next = { ...search, pages: 1, ...changes };
    setWanted(next);
    return next;
  }

  return (
    <SearchContext value={{ search, loading, change, slideTo }}>
      {children}
    </SearchContext>
  );
}

export function useSearch(): SearchControls {
  const controls = useContext(SearchContext);
  if (!controls) throw new Error("useSearch needs a SearchProvider around it.");
  return controls;
}
