import { Pressable, View } from "react-native";
import { useSaved } from "@/saved/use-saved";
import { Icon } from "./icon";

interface SaveHeartProps {
  id: string;
  title: string;
}

export function SaveHeart({ id, title }: SaveHeartProps) {
  const { saved, toggle } = useSaved(id);

  return (
    <Pressable
      role="button"
      aria-label={`Save ${title}`}
      aria-selected={saved}
      onPress={() => {
        toggle();
      }}
      className="absolute top-1.5 right-1.5 size-12 items-center justify-center active:scale-90"
    >
      <Heart
        inside={saved ? "accent-accent" : "accent-black/45"}
        outline="accent-white"
      />
    </Pressable>
  );
}

interface SaveButtonProps {
  id: string;
  className: string;
}

export function SaveButton({ id, className }: SaveButtonProps) {
  const { saved, toggle } = useSaved(id);

  return (
    <Pressable
      role="button"
      aria-label="Save this home"
      aria-selected={saved}
      onPress={() => {
        toggle();
      }}
      className={className}
    >
      <Heart
        inside={saved ? "accent-accent" : undefined}
        outline={saved ? "accent-accent" : "accent-black"}
      />
    </Pressable>
  );
}

function Heart({ inside, outline }: { inside?: string; outline: string }) {
  return (
    <View className="size-7">
      {inside && (
        <Icon
          name="heart-filled"
          className="absolute size-7"
          tintColorClassName={inside}
        />
      )}
      <Icon name="heart" className="size-7" tintColorClassName={outline} />
    </View>
  );
}
