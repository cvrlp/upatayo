import {
  everywhere,
  FIRST_SEARCH,
  type PlaceChoice,
  type Search,
} from "@upatayo/shared";
import { createContext, type ReactNode, useContext, useState } from "react";

interface SearchControls {
  search: Search;
  place: PlaceChoice;
  change(changes: Partial<Search>): void;
  choosePlace(place: PlaceChoice): void;
}

const SearchContext = createContext<SearchControls | null>(null);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [search, setSearch] = useState(FIRST_SEARCH);
  const [chosen, setChosen] = useState(everywhere);

  function change(changes: Partial<Search>) {
    setSearch((before) => ({ ...before, ...changes }));
  }

  function choosePlace(place: PlaceChoice) {
    setChosen(place);
    change({ place: place.code });
  }

  return (
    <SearchContext
      value={{
        search,
        place: search.place ? chosen : everywhere,
        change,
        choosePlace,
      }}
    >
      {children}
    </SearchContext>
  );
}

export function useSearch(): SearchControls {
  const controls = useContext(SearchContext);
  if (!controls) throw new Error("useSearch needs a SearchProvider around it");
  return controls;
}
