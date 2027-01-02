import { useEffect, useState, useSyncExternalStore } from "react";
import {
  AccessibilityInfo,
  Animated,
  Platform,
  Text,
  View,
} from "react-native";

const SHOWN_FOR_MS = 6_000;

interface Message {
  text: string;
}

let current: Message | null = null;
let hiding: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function say(text: string) {
  clearTimeout(hiding);
  show({ text });
  hiding = setTimeout(() => show(null), SHOWN_FOR_MS);
  if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
}

export function Messages() {
  const message = useSyncExternalStore(listen, () => current);

  return (
    <View
      pointerEvents="none"
      className="bottom-safe-offset-24 absolute inset-x-5 items-center"
    >
      {message && <MessageBox key={message.text} text={message.text} />}
    </View>
  );
}

function MessageBox({ text }: Message) {
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <View
        accessible
        role="alert"
        aria-live="polite"
        className="max-w-100 rounded-2xl bg-black px-5 py-3.5 shadow-[0_8px_30px_rgb(0_0_0/0.22)]"
      >
        <Text className="font-sans text-base text-white">{text}</Text>
      </View>
    </Animated.View>
  );
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(message: Message | null) {
  current = message;
  for (const listener of listeners) listener();
}
