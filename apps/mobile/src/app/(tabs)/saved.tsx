import { router, useIsFocused } from "expo-router";
import { type ReactNode, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { Button } from "@/components/button";
import { CannotConnect } from "@/components/cannot-connect";
import { useCardGrid } from "@/components/card-grid";
import { GoneHome } from "@/components/gone-home";
import { HomeCard } from "@/components/home-card";
import { LoadingCard } from "@/components/loading-card";
import { ScreenTitle } from "@/components/screen-title";
import { useSavedHomes } from "@/saved/use-saved";

export default function SavedScreen() {
  const saved = useSavedHomes(useIsFocused());
  const { homes, signedOut, refresh } = saved;
  const { cardWidth, columns, rowStyle } = useCardGrid();
  const [refreshing, setRefreshing] = useState(false);

  async function pullToRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  return (
    <View className="pt-safe flex-1 bg-white">
      <FlatList
        key={signedOut ? "signed-out" : columns}
        aria-label="Saved homes"
        data={signedOut ? [] : homes}
        keyExtractor={({ id }) => id}
        renderItem={({ item: { id, home } }) =>
          home ? (
            <HomeCard home={home} width={cardWidth} />
          ) : (
            <GoneHome id={id} width={cardWidth} onRemoved={refresh} />
          )
        }
        numColumns={columns}
        columnWrapperStyle={rowStyle}
        contentContainerClassName="gap-8 px-5 pt-10 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={pullToRefresh}
            enabled={homes !== undefined && !signedOut}
            colorsClassName="accent-accent"
          />
        }
        ListHeaderComponent={<ScreenTitle>Saved homes</ScreenTitle>}
        ListEmptyComponent={
          <NothingToShow saved={saved} cardWidth={cardWidth} />
        }
      />
    </View>
  );
}

interface NothingToShowProps {
  saved: ReturnType<typeof useSavedHomes>;
  cardWidth: number;
}

function NothingToShow({ saved, cardWidth }: NothingToShowProps) {
  const { person, signIn, reload } = useAuth();
  const { homes, signedOut, cannotConnect, refresh } = saved;

  if (signedOut) {
    return (
      <Advice text="Sign in to see the homes you saved.">
        <Button title="Sign in" onPress={signIn} />
      </Advice>
    );
  }
  if (person.state === "unavailable")
    return <CannotConnect onTryAgain={reload} />;
  if (cannotConnect) return <CannotConnect onTryAgain={refresh} />;
  if (!homes) return <LoadingCard width={cardWidth} />;
  return (
    <Advice text="You have no saved homes yet. Tap the heart on a home to keep it here.">
      <Button title="See homes" onPress={() => router.navigate("/")} />
    </Advice>
  );
}

function Advice({ text, children }: { text: string; children: ReactNode }) {
  return (
    <View className="gap-6">
      <Text className="font-sans text-lg text-quiet">{text}</Text>
      {children}
    </View>
  );
}
