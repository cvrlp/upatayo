import { ActivityIndicator, ScrollView, Text } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { Alert } from "@/components/alert";
import { Button } from "@/components/button";
import { CannotConnect } from "@/components/cannot-connect";
import { ScreenTitle } from "@/components/screen-title";

export default function AccountScreen() {
  const { person, signInFailed, reload, signIn, signOut } = useAuth();

  return (
    <ScrollView
      className="pt-safe flex-1 bg-white"
      contentContainerClassName="gap-6 px-5 pt-10 pb-10"
    >
      <ScreenTitle>Your account</ScreenTitle>
      {person.state === "loading" && (
        <ActivityIndicator
          aria-label="Loading"
          size="large"
          colorClassName="accent-accent"
          className="min-h-12 self-start"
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
          <Text className="font-sans text-lg text-quiet">
            Signed in as {person.email}
          </Text>
          <Button quiet title="Sign out" onPress={signOut} />
        </>
      )}
      {person.state === "unavailable" && <CannotConnect onTryAgain={reload} />}
    </ScrollView>
  );
}
