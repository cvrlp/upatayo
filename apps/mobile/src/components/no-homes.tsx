import type { PriceStepsResponse } from "@upatayo/api-client";
import { adviceFor } from "@upatayo/shared";
import { Text, View } from "react-native";
import { useSearch } from "@/search/search-provider";
import { Button } from "./button";

export function NoHomes({ prices }: { prices: PriceStepsResponse }) {
  const { search, place, change } = useSearch();
  const { title, text, button, changes } = adviceFor(
    search,
    prices,
    search.place ? { name: place.label } : null,
  );

  return (
    <View className="gap-2 py-6">
      <Text
        role="heading"
        className="font-display text-[28px]/[34px] tracking-[-0.4px] text-black"
      >
        {title}
      </Text>
      <Text className="mb-4 font-sans text-lg text-quiet">{text}</Text>
      {button && <Button title={button} onPress={() => change(changes)} />}
    </View>
  );
}
