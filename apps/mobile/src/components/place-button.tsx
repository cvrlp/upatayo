import { BUDGET, budgetLabel } from "@upatayo/shared";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSearch } from "@/search/search-provider";
import { Icon } from "./icon";

export function PlaceButton() {
  const { search, place } = useSearch();
  const budget =
    search.budget >= BUDGET.max
      ? "Any budget"
      : `Up to ${budgetLabel(search.budget)} a month`;

  return (
    <Pressable
      role="button"
      aria-label={`Change place, ${place.label}, ${budget}`}
      onPress={() => router.navigate("/places")}
      className="flex-row items-center gap-3.5 rounded-full border border-line bg-white py-2 pr-2 pl-6 shadow-[0_6px_20px_rgb(0_0_0/0.07)] active:bg-soft"
    >
      <View className="flex-1">
        <Text numberOfLines={1} className="font-strong text-base text-black">
          {place.label}
        </Text>
        <Text numberOfLines={1} className="font-sans text-sm text-quiet">
          {budget}
        </Text>
      </View>
      <View className="size-11 items-center justify-center rounded-full bg-accent">
        <Icon
          name="search"
          className="size-4.75"
          tintColorClassName="accent-white"
        />
      </View>
    </Pressable>
  );
}
