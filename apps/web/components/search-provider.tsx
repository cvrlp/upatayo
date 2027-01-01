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
import { addressOf, type Search } from "@/lib/search";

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
  children: ReactNode;
}

export function SearchProvider({ current, children }: SearchProviderProps) {
  const router = useRouter();
  const [wanted, setWanted] = useState<Search | null>(null);
  const [loading, startTransition] = useTransition();
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = wanted ?? current;

  useLayoutEffect(
    () => () => {
      clearTimeout(pause.current);
      setWanted(null);
    },
    [],
  );

  function change(changes: Partial<Search>) {
    const next = want(changes);
    const scroll = next.place !== search.place;
    startTransition(() => {
      setWanted(null);
      router.push(addressOf(next), { scroll });
    });
  }

  function slideTo(budget: number) {
    const next = want({ budget });
    pause.current = setTimeout(() => {
      startTransition(() => {
        setWanted(null);
        router.replace(addressOf(next), { scroll: false });
      });
    }, PAUSE_AFTER_SLIDING);
  }

  function want(changes: Partial<Search>): Search {
    clearTimeout(pause.current);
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
