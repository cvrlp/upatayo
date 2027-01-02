import { Pressable, Text } from "react-native";

const shape = "min-h-12 justify-center self-start rounded-full px-6 py-2";

interface ButtonProps {
  title: string;
  quiet?: boolean;
  onPress(): void;
}

export function Button({ title, quiet = false, onPress }: ButtonProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      className={
        quiet
          ? `${shape} bg-soft active:bg-soft-dark`
          : `${shape} bg-accent active:bg-accent-dark`
      }
    >
      <Text
        className={
          quiet
            ? "font-strong text-base text-black"
            : "font-strong text-base text-white"
        }
      >
        {title}
      </Text>
    </Pressable>
  );
}
