import { View } from "react-native";
import { Alert } from "./alert";
import { Button } from "./button";

export function CannotConnect({ onTryAgain }: { onTryAgain(): void }) {
  return (
    <View className="gap-6">
      <Alert message="Cannot connect to upatayo. Check your internet and try again." />
      <Button title="Try again" onPress={onTryAgain} />
    </View>
  );
}
