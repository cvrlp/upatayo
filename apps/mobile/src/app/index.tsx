import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/auth/auth-provider";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { colors, fonts } from "@/theme";

export default function HomeScreen() {
  const { person, signInFailed, reload, signIn, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.screen}>
      <Image
        source={require("../../assets/logo.png")}
        style={styles.logo}
        alt=""
      />
      <Text role="heading" style={styles.heading}>
        upatayo
      </Text>
      <View style={styles.status}>
        {person.state === "loading" && (
          <ActivityIndicator
            accessibilityLabel="Loading"
            color={colors.accent}
            size="large"
            style={styles.loading}
          />
        )}
        {person.state === "signed-out" && (
          <>
            {signInFailed && (
              <Alert message="Sign-in did not work. Please try again." />
            )}
            <Button title="Sign in" onPress={signIn} />
          </>
        )}
        {person.state === "signed-in" && (
          <>
            <Text style={styles.text}>Signed in as {person.email}</Text>
            <Button quiet title="Sign out" onPress={signOut} />
          </>
        )}
        {person.state === "unavailable" && (
          <>
            <Alert message="Cannot connect to upatayo. Check your internet and try again." />
            <Button title="Try again" onPress={reload} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 24,
    backgroundColor: colors.background,
  },
  logo: { width: 64, height: 64 },
  heading: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 44,
    letterSpacing: -1.76,
    lineHeight: 48,
  },
  status: { gap: 24, minHeight: 148 },
  loading: { alignSelf: "flex-start", minHeight: 48 },
  text: {
    color: colors.quiet,
    fontFamily: fonts.text,
    fontSize: 18,
    lineHeight: 27,
  },
});
