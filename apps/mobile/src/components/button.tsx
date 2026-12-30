import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts } from "@/theme";

interface ButtonProps {
  title: string;
  quiet?: boolean;
  onPress(): void;
}

export function Button({ title, quiet = false, onPress }: ButtonProps) {
  const look = quiet ? quietLook : accentLook;

  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed ? look.pressed : look.button,
      ]}
    >
      <Text style={[styles.title, look.title]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 24,
  },
  title: { fontFamily: fonts.textStrong, fontSize: 16 },
});

const accentLook = StyleSheet.create({
  button: { backgroundColor: colors.accent },
  pressed: { backgroundColor: colors.accentDark },
  title: { color: colors.accentText },
});

const quietLook = StyleSheet.create({
  button: { backgroundColor: colors.soft },
  pressed: { backgroundColor: colors.softDark },
  title: { color: colors.text },
});
