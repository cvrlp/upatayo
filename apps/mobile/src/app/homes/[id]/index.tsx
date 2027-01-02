import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { CannotConnect } from "@/components/cannot-connect";
import { HomeDetails } from "@/components/home-details";
import { Icon } from "@/components/icon";
import { PhotoPager } from "@/components/photo-pager";
import { SaveButton } from "@/components/save-heart";
import { ScreenTitle } from "@/components/screen-title";
import { isRefusal } from "@/query-client";
import { useHome } from "@/search/use-homes";

const TALLEST_PHOTO = 460;
const HEADER = 100;

const plainButton =
  "size-11.5 items-center justify-center rounded-full bg-soft active:bg-soft-dark";
const raisedButton =
  "size-11.5 items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgb(0_0_0/0.18)] active:bg-soft";

export default function HomeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: home, error, isPaused, refetch } = useHome(id);
  const { width } = useWindowDimensions();
  const height = Math.min(width * 0.96, TALLEST_PHOTO);
  const [pastPhotos, setPastPhotos] = useState(false);

  const roundButton = pastPhotos ? plainButton : raisedButton;

  const showPhotos = (index: number) =>
    router.navigate(`/homes/${id}/photos?first=${index}`);

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        contentContainerClassName="pb-safe-offset-10"
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) =>
          setPastPhotos(nativeEvent.contentOffset.y > height - HEADER)
        }
      >
        {home ? (
          <>
            <View>
              <PhotoPager
                photos={home.photos}
                size="large"
                width={width}
                height={height}
                onPress={showPhotos}
              />
              {home.photos.length > 1 && (
                <Pressable
                  role="button"
                  onPress={() => showPhotos(0)}
                  className="absolute right-4 bottom-4 min-h-11 justify-center rounded-full bg-white px-5 shadow-[0_2px_8px_rgb(0_0_0/0.18)] active:bg-soft"
                >
                  <Text className="font-strong text-base text-black">
                    Show all {home.photos.length} photos
                  </Text>
                </Pressable>
              )}
            </View>
            <HomeDetails home={home} />
          </>
        ) : isRefusal(error) ? (
          <View className="pt-safe-offset-20 gap-6 px-5">
            <ScreenTitle>This home is no longer available</ScreenTitle>
            <Text className="font-sans text-lg text-quiet">
              It may be rented, or the landlord may have taken it down.
            </Text>
            <Button
              title="See other homes"
              onPress={() => router.dismissTo("/")}
            />
          </View>
        ) : error || isPaused ? (
          <View className="pt-safe-offset-20 px-5">
            <CannotConnect onTryAgain={refetch} />
          </View>
        ) : (
          <View accessible role="progressbar" aria-label="Loading this home">
            <View className="bg-soft" style={{ height }} />
            <View className="mx-5 mt-7 h-8 w-4/5 rounded-full bg-soft" />
            <View className="mx-5 mt-4 h-5 w-2/5 rounded-full bg-soft" />
          </View>
        )}
      </ScrollView>
      <View
        pointerEvents="box-none"
        className={
          pastPhotos
            ? "pt-safe-offset-2 absolute inset-x-0 top-0 flex-row justify-between border-b border-line bg-white px-4 pb-2"
            : "pt-safe-offset-2 absolute inset-x-0 top-0 flex-row justify-between px-4 pb-2"
        }
      >
        <Pressable
          role="button"
          aria-label="Back"
          onPress={goBack}
          className={roundButton}
        >
          <Icon name="back" className="size-5" />
        </Pressable>
        {home && <SaveButton id={id} className={roundButton} />}
      </View>
    </View>
  );
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
