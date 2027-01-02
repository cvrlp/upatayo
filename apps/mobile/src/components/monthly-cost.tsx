import type { HomeResponse } from "@upatayo/api-client";
import { peso } from "@upatayo/shared";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export function MonthlyCost({ home }: { home: HomeResponse }) {
  const [inCash, setInCash] = useState(false);

  return (
    <View className="rounded-[28px] border border-line bg-white p-6 shadow-[0_14px_44px_rgb(0_0_0/0.1)]">
      <Text aria-live="polite" className="font-sans text-[17px] text-black">
        <Text className="font-display text-[42px] tracking-[-1.9px]">
          {peso(inCash ? home.rentCentavos : home.monthlyTotalCentavos)}
        </Text>
        {"  a month"}
      </Text>
      <View
        role="radiogroup"
        aria-label="How you pay rent"
        className="mt-4 mb-4 flex-row rounded-full bg-soft p-1"
      >
        <Way
          label="Pay online"
          chosen={!inCash}
          onChoose={() => setInCash(false)}
        />
        <Way
          label="Pay in cash"
          chosen={inCash}
          onChoose={() => setInCash(true)}
        />
      </View>
      <Amount label="Rent" amount={peso(home.rentCentavos)} />
      <Amount
        label="Service fee"
        amount={inCash ? "None" : peso(home.serviceFeeCentavos)}
      />
      <Text className="mt-4 text-center font-sans text-[15px] text-quiet">
        You only pay after you sign a lease.
      </Text>
    </View>
  );
}

interface WayProps {
  label: string;
  chosen: boolean;
  onChoose(): void;
}

function Way({ label, chosen, onChoose }: WayProps) {
  const shape =
    "min-h-11 flex-1 items-center justify-center rounded-full px-2 py-1";

  return (
    <Pressable
      role="radio"
      aria-checked={chosen}
      onPress={onChoose}
      className={
        chosen
          ? `${shape} bg-white shadow-[0_1px_5px_rgb(0_0_0/0.16)]`
          : `${shape} active:bg-soft-dark`
      }
    >
      <Text className="font-strong text-center text-base text-black">
        {label}
      </Text>
    </Pressable>
  );
}

function Amount({ label, amount }: { label: string; amount: string }) {
  return (
    <View accessible className="flex-row justify-between gap-4 py-0.75">
      <Text className="font-sans text-base text-quiet">{label}</Text>
      <Text className="font-sans text-base text-black">{amount}</Text>
    </View>
  );
}
