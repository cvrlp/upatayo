import { View } from "react-native";
import { photoHeight } from "./card-grid";

export function LoadingCard({ width }: { width: number }) {
  return (
    <View aria-label="Loading homes" accessible role="progressbar">
      <View
        className="rounded-[22px] bg-soft"
        style={{ width, height: photoHeight(width) }}
      />
      <View className="mt-4 h-4 w-2/5 rounded-full bg-soft" />
      <View className="mt-3 h-4 w-3/5 rounded-full bg-soft" />
    </View>
  );
}
