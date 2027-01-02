import { Pressable, Text, View } from "react-native";
import { useSaved } from "@/saved/use-saved";
import { photoHeight } from "./card-grid";

interface GoneHomeProps {
  id: string;
  width: number;
  onRemoved(): void;
}

export function GoneHome({ id, width, onRemoved }: GoneHomeProps) {
  const { saved, toggle } = useSaved(id);

  async function remove() {
    await toggle();
    onRemoved();
  }

  return (
    <View
      className="items-center justify-center gap-5 rounded-[22px] bg-soft p-6"
      style={{ width, height: photoHeight(width) }}
    >
      <Text className="text-center font-sans text-lg text-quiet">
        This home is no longer available.
      </Text>
      <Pressable
        role="button"
        disabled={!saved}
        onPress={remove}
        className="min-h-12 justify-center rounded-full bg-white px-6 py-2 active:bg-soft-dark"
      >
        <Text className="font-strong text-base text-black">
          {saved ? "Remove" : "Removing"}
        </Text>
      </Pressable>
    </View>
  );
}
