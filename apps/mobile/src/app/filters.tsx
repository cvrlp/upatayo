import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { movingDates } from "@/search/moving-dates";
import { useSearch } from "@/search/search-provider";

const sizes = [20, 30, 50, 80];

export default function FiltersScreen() {
  const { search, change } = useSearch();
  const [availableBy, setAvailableBy] = useState(search.availableBy);
  const [minFloorArea, setMinFloorArea] = useState(search.minFloorArea);

  function apply(changes: Partial<typeof search>) {
    change(changes);
    router.back();
  }

  return (
    <View className="pb-safe-offset-5 gap-7 bg-white px-5 pt-7">
      <Choices title="Move in by">
        <Chip
          role="radio"
          label="Any time"
          on={availableBy === null}
          onPress={() => setAvailableBy(null)}
        />
        {movingDates(new Date()).map(({ date, label, fullLabel }) => (
          <Chip
            key={date}
            role="radio"
            label={label}
            aria-label={fullLabel}
            on={availableBy === date}
            onPress={() => setAvailableBy(date)}
          />
        ))}
      </Choices>
      <Choices title="Smallest size in square meters">
        <Chip
          role="radio"
          label="Any"
          aria-label="Any size"
          on={minFloorArea === null}
          onPress={() => setMinFloorArea(null)}
        />
        {sizes.map((size) => (
          <Chip
            key={size}
            role="radio"
            label={`${size}`}
            aria-label={`At least ${size} square meters`}
            on={minFloorArea === size}
            onPress={() => setMinFloorArea(size)}
          />
        ))}
      </Choices>
      <View className="flex-row justify-between">
        <Button
          quiet
          title="Clear"
          onPress={() => apply({ availableBy: null, minFloorArea: null })}
        />
        <Button
          title="Show homes"
          onPress={() => apply({ availableBy, minFloorArea })}
        />
      </View>
    </View>
  );
}

function Choices({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View role="radiogroup" aria-label={title} className="gap-3">
      <Text className="font-strong text-[17px] text-black">{title}</Text>
      <View className="flex-row flex-wrap gap-2.5">{children}</View>
    </View>
  );
}
