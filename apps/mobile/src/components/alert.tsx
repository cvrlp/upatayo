import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@/theme";

export function Alert({ message }: { message: string }) {
  return (
    <View accessible role="alert" style={styles.box}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: "flex-start",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.alertSoft,
  },
  text: {
    color: colors.alert,
    fontFamily: fonts.text,
    fontSize: 17,
    lineHeight: 25,
  },
});
