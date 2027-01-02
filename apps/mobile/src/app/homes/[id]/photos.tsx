import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Text, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { Picture } from "@/components/picture";
import { useHome } from "@/search/use-homes";

const GAP = 10;

export default function PhotosScreen() {
  const { id, first } = useLocalSearchParams<{ id: string; first?: string }>();
  const { data: home } = useHome(id);
  const { width } = useWindowDimensions();
  const photos = home?.photos ?? [];

  const heightOf = (index: number) => {
    const photo = photos[index];
    return photo ? (width * photo.height) / photo.width : 0;
  };
  const offsetOf = (index: number) =>
    photos
      .slice(0, index)
      .reduce((total, _, before) => total + heightOf(before) + GAP, 0);

  return (
    <View className="pt-safe flex-1 bg-white">
      <View className="flex-row items-center justify-between gap-4 px-5 py-3">
        <Text
          role="heading"
          numberOfLines={1}
          className="font-strong flex-1 text-[17px] text-black"
        >
          {home?.title}
        </Text>
        <Button quiet title="Close" onPress={() => router.back()} />
      </View>
      {home && (
        <FlatList
          data={photos}
          keyExtractor={(photo) => photo.id}
          initialScrollIndex={Math.min(Number(first) || 0, photos.length - 1)}
          getItemLayout={(_, index) => ({
            index,
            length: heightOf(index) + GAP,
            offset: offsetOf(index),
          })}
          contentContainerClassName="pb-safe"
          renderItem={({ item, index }) => (
            <Picture
              accessible
              alt={`${home.title}, ${index + 1} of ${photos.length}`}
              source={item.large}
              placeholder={item.medium}
              transition={150}
              className="bg-soft"
              style={{ width, height: heightOf(index), marginBottom: GAP }}
            />
          )}
        />
      )}
    </View>
  );
}
