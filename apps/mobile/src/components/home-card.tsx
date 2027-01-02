import type { HomeCard as Home } from "@upatayo/api-client";
import { homeSummary, peso } from "@upatayo/shared";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { PhotoPager } from "./photo-pager";

const HEIGHT_FOR_WIDTH = 0.92;

interface HomeCardProps {
  home: Home;
  width: number;
  faded: boolean;
}

export function HomeCard({ home, width, faded }: HomeCardProps) {
  const open = () => router.navigate(`/homes/${home.id}`);
  const price = peso(home.monthlyTotalCentavos);
  const summary = homeSummary(home);

  return (
    <Pressable
      role="link"
      aria-label={`${home.title}, ${home.spot}, ${summary}, ${price} a month`}
      onPress={open}
      className={faded ? "opacity-60" : ""}
      style={{ width }}
    >
      <View className="overflow-hidden rounded-[22px]">
        <PhotoPager
          photos={home.photos}
          size="medium"
          width={width}
          height={width * HEIGHT_FOR_WIDTH}
          onPress={open}
        />
      </View>
      <View className="mx-0.5 pt-3">
        <Text className="font-strong text-[17px]/[23px] text-black">
          {home.spot}
        </Text>
        <Text className="font-sans text-base text-quiet">{summary}</Text>
        <Text className="mt-0.5 font-sans text-[17px]/[25px] text-black">
          <Text className="font-strong">{price}</Text> a month
        </Text>
      </View>
    </Pressable>
  );
}
