import { Pressable, type PressableProps, Text } from "react-native";

const shape =
  "min-h-11.5 min-w-11.5 items-center justify-center rounded-full px-5 py-2";

interface ChipProps extends PressableProps {
  label: string;
  on: boolean;
}

export function Chip({ label, on, ...props }: ChipProps) {
  return (
    <Pressable
      role="button"
      aria-selected={on}
      className={
        on
          ? `${shape} bg-accent active:bg-accent-dark`
          : `${shape} bg-soft active:bg-soft-dark`
      }
      {...props}
    >
      <Text
        className={
          on
            ? "font-strong text-base text-white"
            : "font-strong text-base text-black"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
