import { Text, View } from "react-native";

export function Alert({ message }: { message: string }) {
  return (
    <View
      accessible
      role="alert"
      className="self-start rounded-2xl bg-alert-soft px-5 py-3.5"
    >
      <Text className="font-sans text-[17px]/[25px] text-alert">{message}</Text>
    </View>
  );
}
