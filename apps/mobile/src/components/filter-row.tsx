import { sizeChoices } from "@upatayo/shared";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSearch } from "@/search/search-provider";
import { Chip } from "./chip";

export function FilterRow() {
  const { search, change } = useSearch();
  const { pets, furnished, minFloorArea, availableBy } = search;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-5"
      contentContainerClassName="items-center gap-2.5 px-5 pt-5.5 pb-6.5"
    >
      {sizeChoices.map(({ label, bedrooms }) => (
        <Chip
          key={label}
          label={label}
          on={search.bedrooms === bedrooms}
          onPress={() => change({ bedrooms })}
        />
      ))}
      <View className="mx-1 h-6.5 w-px bg-line" />
      <Chip
        label="Pets allowed"
        on={pets}
        onPress={() => change({ pets: !pets })}
      />
      <Chip
        label="Furnished"
        on={furnished}
        onPress={() => change({ furnished: !furnished })}
      />
      <Chip
        label="More filters"
        on={minFloorArea !== null || availableBy !== null}
        onPress={() => router.navigate("/filters")}
      />
    </ScrollView>
  );
}
