import type { HomeCard as Home } from "@upatayo/api-client";
import { homeSummary, peso } from "@upatayo/shared";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { photoHeight } from "./card-grid";
import { PhotoPager } from "./photo-pager";
import { SaveHeart } from "./save-heart";

interface HomeCardProps {
  home: Home;
  width: number;
  faded?: boolean;
}

export function HomeCard({ home, width, faded = false }: HomeCardProps) {
  const open = () => router.navigate(`/homes/${home.id}`);
  const price = peso(home.monthlyTotalCentavos);
  const summary = homeSummary(home);

  return (
    <View className={faded ? "opacity-60" : ""} style={{ width }}>
      <Pressable
        role="link"
        aria-label={`${home.title}, ${home.spot}, ${summary}, ${price} a month`}
        onPress={open}
      >
        <View className="overflow-hidden rounded-[22px]">
          <PhotoPager
            photos={home.photos}
            size="medium"
            width={width}
            height={photoHeight(width)}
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
      <SaveHeart id={home.id} title={home.title} />
    </View>
  );
}
