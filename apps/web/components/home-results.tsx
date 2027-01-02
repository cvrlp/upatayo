import type { Results } from "@/lib/homes";
import type { SearchPath } from "@/lib/search";
import { BudgetSlider } from "./budget-slider";
import { Filters } from "./filters";
import { HomeCard } from "./home-card";
import { HomeGrid } from "./home-grid";
import { NoHomes } from "./no-homes";
import { ShowMore } from "./show-more";

const CARDS_IN_FIRST_ROW = 4;

interface HomeResultsProps {
  results: Results;
  path: SearchPath;
}

export function HomeResults({ results, path }: HomeResultsProps) {
  const { search, place, homes, hasMore, prices } = results;
  const besideMap = path === "/map";

  return (
    <>
      <BudgetSlider prices={prices} besideMap={besideMap} />
      <Filters />
      <HomeGrid besideMap={besideMap}>
        {homes.map((home, index) => (
          <HomeCard
            key={home.id}
            home={home}
            loadAtOnce={!besideMap && index < CARDS_IN_FIRST_ROW}
          />
        ))}
        {homes.length === 0 && <NoHomes prices={prices} place={place} />}
      </HomeGrid>
      {hasMore && <ShowMore search={search} path={path} />}
    </>
  );
}
