import type { HomeResponse } from "@upatayo/api-client";
import { beforeMovingIn, factsOf } from "@upatayo/shared";
import { Text, View } from "react-native";
import { Icon } from "./icon";
import { MonthlyCost } from "./monthly-cost";

export function HomeDetails({ home }: { home: HomeResponse }) {
  return (
    <View className="gap-8 px-5 pt-6.5">
      <View>
        <Text
          role="heading"
          className="mb-2 font-display text-[32px]/[39px] tracking-[-0.6px] text-black"
        >
          {home.title}
        </Text>
        <Text className="font-sans text-lg text-quiet">{home.spot}</Text>
        <Text className="font-sans text-lg text-quiet">
          Offered by {home.landlordName}
        </Text>
      </View>
      <MonthlyCost home={home} />
      <View className="gap-4">
        {factsOf(home, new Date()).map(({ icon, text }) => (
          <View key={icon} className="flex-row items-center gap-3.5">
            <Icon name={icon} className="size-6.75" />
            <Text className="flex-1 font-sans text-[17px] text-black">
              {text}
            </Text>
          </View>
        ))}
      </View>
      <Part title="About this home" text={home.description} />
      {home.houseRules && <Part title="House rules" text={home.houseRules} />}
      <Part title="Before you move in" text={beforeMovingIn(home)} />
      <Part
        title="Where it is"
        text={`This home is in ${home.spot}. You get the exact address once the landlord confirms your viewing.`}
      />
    </View>
  );
}

function Part({ title, text }: { title: string; text: string }) {
  return (
    <View className="gap-3">
      <Text
        role="heading"
        className="font-display text-2xl/[30px] tracking-[-0.3px] text-black"
      >
        {title}
      </Text>
      <Text className="font-sans text-[17px]/[28px] text-black">{text}</Text>
    </View>
  );
}
