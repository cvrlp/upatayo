import { Text } from "react-native";

export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text
      role="heading"
      className="font-display text-[38px]/[46px] tracking-[-0.9px] text-black"
    >
      {children}
    </Text>
  );
}
