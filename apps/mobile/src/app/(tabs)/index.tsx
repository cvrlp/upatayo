import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Alert } from "@/components/alert";
import { BudgetSlider } from "@/components/budget-slider";
import { Button } from "@/components/button";
import { CannotConnect } from "@/components/cannot-connect";
import { FilterRow } from "@/components/filter-row";
import { HomeCard } from "@/components/home-card";
import { NoHomes } from "@/components/no-homes";
import { PlaceButton } from "@/components/place-button";
import { useSearch } from "@/search/search-provider";
import { useHomes, usePrices } from "@/search/use-homes";
import { useSettled } from "@/search/use-settled";

const EDGE = 20;
const GAP = 22;
const WIDEST_CARD = 440;

export default function HomesScreen() {
  const { search } = useSearch();
  const settled = useSettled(search);
  const homes = useHomes(settled);
  const prices = usePrices(settled);
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();

  const columns = Math.ceil((width - 2 * EDGE) / WIDEST_CARD);
  const cardWidth = (width - 2 * EDGE - (columns - 1) * GAP) / columns;

  const waitsForInternet =
    homes.fetchStatus === "paused" &&
    (homes.isPending || homes.isPlaceholderData);
  const cannotConnect = homes.isLoadingError || waitsForInternet;
  const shown = cannotConnect
    ? []
    : homes.data?.pages.flatMap((page) => page.homes);

  function tryAgain() {
    homes.refetch();
    prices.refetch();
  }

  async function refresh() {
    setRefreshing(true);
    await Promise.all([homes.startOver(), prices.refetch()]);
    setRefreshing(false);
  }

  function loadMore() {
    if (homes.hasNextPage && !homes.isFetching && !homes.isFetchNextPageError)
      homes.fetchNextPage();
  }

  return (
    <View className="pt-safe flex-1 bg-white">
      <View className="px-5 pt-2 pb-3">
        <PlaceButton />
      </View>
      <FlatList
        key={`${columns} ${settled.place}`}
        aria-label="Homes"
        data={shown}
        keyExtractor={(home) => home.id}
        renderItem={({ item }) => (
          <HomeCard
            home={item}
            width={cardWidth}
            faded={homes.isPlaceholderData}
          />
        )}
        numColumns={columns}
        columnWrapperStyle={columns > 1 && { gap: GAP }}
        contentContainerClassName="gap-8 px-5 pb-10"
        onEndReached={loadMore}
        onEndReachedThreshold={1}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colorsClassName="accent-accent"
          />
        }
        ListHeaderComponent={
          <View className="-mb-8 pt-5">
            <BudgetSlider prices={cannotConnect ? undefined : prices.data} />
            <FilterRow />
          </View>
        }
        ListEmptyComponent={
          cannotConnect ? (
            <CannotConnect onTryAgain={tryAgain} />
          ) : homes.data && prices.data ? (
            <NoHomes prices={prices.data} />
          ) : (
            <LoadingCard width={cardWidth} />
          )
        }
        ListFooterComponent={
          homes.isFetchNextPageError ? (
            <View className="gap-4">
              <Alert message="Cannot load more homes." />
              <Button title="Try again" onPress={() => homes.fetchNextPage()} />
            </View>
          ) : homes.hasNextPage && shown?.length ? (
            <ActivityIndicator
              aria-label="Loading more homes"
              size="large"
              colorClassName="accent-accent"
            />
          ) : (
            <End pages={homes.data?.pages} />
          )
        }
      />
    </View>
  );
}

function End({ pages = [] }: { pages?: { next?: string | null }[] }) {
  if (!pages.at(-1)?.next) return null;
  return (
    <Text className="text-center font-sans text-lg text-quiet">
      Choose a place or a filter to see other homes.
    </Text>
  );
}

function LoadingCard({ width }: { width: number }) {
  return (
    <View aria-label="Loading homes" accessible role="progressbar">
      <View
        className="rounded-[22px] bg-soft"
        style={{ width, height: width * 0.92 }}
      />
      <View className="mt-4 h-4 w-2/5 rounded-full bg-soft" />
      <View className="mt-3 h-4 w-3/5 rounded-full bg-soft" />
    </View>
  );
}
