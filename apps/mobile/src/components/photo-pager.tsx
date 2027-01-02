import type { PhotoResponse } from "@upatayo/api-client";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Picture } from "./picture";

interface PhotoPagerProps {
  photos: PhotoResponse[];
  size: "medium" | "large";
  width: number;
  height: number;
  onPress(index: number): void;
}

export function PhotoPager({
  photos,
  size,
  width,
  height,
  onPress,
}: PhotoPagerProps) {
  const [shown, setShown] = useState(0);
  const [furthest, setFurthest] = useState(0);

  function see(offset: number) {
    const index = Math.round(offset / width);
    setShown(index);
    setFurthest((before) => Math.max(before, index));
  }

  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      className="bg-soft"
      style={{ width, height }}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => see(nativeEvent.contentOffset.x)}
      >
        {photos.map((photo, index) => (
          <Pressable
            key={photo.id}
            accessible={false}
            style={{ width, height }}
            onPress={() => onPress(index)}
          >
            {index <= furthest + 1 && (
              <Picture
                source={photo[size]}
                placeholder={size === "large" ? photo.medium : undefined}
                placeholderContentFit="cover"
                recyclingKey={photo.id}
                transition={150}
                className="size-full"
              />
            )}
          </Pressable>
        ))}
      </ScrollView>
      {size === "medium" && photos.length > 1 && (
        <View
          pointerEvents="none"
          className="absolute inset-x-0 bottom-3.5 flex-row justify-center gap-1.5"
        >
          {photos.map((photo, index) => (
            <View
              key={photo.id}
              className={
                index === shown
                  ? "h-1.75 w-4.5 rounded-sm bg-white"
                  : "h-1.75 w-1.75 rounded-sm bg-white/65"
              }
            />
          ))}
        </View>
      )}
    </View>
  );
}
