import { NativeTabs } from "expo-router/native-tabs";
import { withUniwind } from "uniwind";

const Tabs = withUniwind(NativeTabs);

export default function TabsLayout() {
  return (
    <Tabs
      backgroundColorClassName="accent-white"
      tintColorClassName="accent-accent"
      indicatorColorClassName="accent-accent-soft"
      labelStyle={{ fontFamily: "WixMadeforText_600SemiBold" }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon
          src={{
            default: require("../../../assets/icons/house.png"),
            selected: require("../../../assets/icons/house-filled.png"),
          }}
        />
        <NativeTabs.Trigger.Label>Homes</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Icon
          src={{
            default: require("../../../assets/icons/saved.png"),
            selected: require("../../../assets/icons/saved-filled.png"),
          }}
        />
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Icon
          src={{
            default: require("../../../assets/icons/person.png"),
            selected: require("../../../assets/icons/person-filled.png"),
          }}
        />
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </Tabs>
  );
}
