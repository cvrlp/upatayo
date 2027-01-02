import { everywhere, popularPlaces, toPlaceChoice } from "@upatayo/shared";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { Button } from "@/components/button";
import { useSearch } from "@/search/search-provider";
import { usePlaces } from "@/search/use-homes";
import { useSettled } from "@/search/use-settled";

export default function PlacesScreen() {
  const { place, choosePlace } = useSearch();
  const [text, setText] = useState("");
  const query = useSettled(text.trim());
  const found = usePlaces(query);

  const searching = query.length >= 2;
  const failed = searching && (found.isError || found.isPaused);
  const choices = searching ? found.data?.map(toPlaceChoice) : popularPlaces;

  return (
    <View className="pt-safe flex-1 bg-white">
      <View className="flex-row items-center gap-3 px-5 pt-3 pb-2">
        <TextInput
          autoFocus
          aria-label="City or town"
          placeholder="Search a city or town"
          placeholderTextColorClassName="accent-quiet"
          autoCorrect={false}
          returnKeyType="search"
          value={text}
          onChangeText={setText}
          className="min-h-13 flex-1 rounded-full bg-soft px-5 font-sans text-[17px] text-black"
        />
        <Button quiet title="Close" onPress={() => router.back()} />
      </View>
      <FlatList
        data={failed ? [] : choices}
        keyExtractor={({ code }) => code ?? everywhere.label}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-3 pb-safe-offset-4"
        ListEmptyComponent={
          <Text
            aria-live="polite"
            className="p-4 font-sans text-base text-quiet"
          >
            {failed && "The search did not work. Please try again."}
            {!failed &&
              found.data &&
              "No city or town with this name. Check the spelling."}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            role="button"
            aria-selected={item.code === place.code}
            onPress={() => {
              choosePlace(item);
              router.back();
            }}
            className={
              item.code === place.code
                ? "rounded-[18px] bg-accent-soft px-4 py-2.5"
                : "rounded-[18px] px-4 py-2.5 active:bg-soft"
            }
          >
            <Text className="font-strong text-[17px] text-black">
              {item.label}
            </Text>
            <Text className="font-sans text-[15px] text-quiet">
              {item.hint}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
