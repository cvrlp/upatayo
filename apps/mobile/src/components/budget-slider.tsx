import Slider from "@react-native-community/slider";
import type { PriceStepsResponse } from "@upatayo/api-client";
import { BUDGET, budgetLabel, homesLabel, homesWithin } from "@upatayo/shared";
import { Text, View } from "react-native";
import { useSearch } from "@/search/search-provider";

const MOST_LARGE_DOTS = 24;

export function BudgetSlider({ prices }: { prices?: PriceStepsResponse }) {
  const { search, change } = useSearch();
  const { budget } = search;
  const anyBudget = budget >= BUDGET.max;
  const label = budgetLabel(budget);
  const steps = prices?.steps ?? [];

  return (
    <View>
      <Text
        role="heading"
        className="font-display text-[40px]/[48px] tracking-[-1.2px] text-black"
      >
        {anyBudget ? "Homes at\n" : "Homes up to\n"}
        {anyBudget ? label : `${label} a month`}
      </Text>
      <View className="mt-4 h-16 justify-center">
        <View className="absolute inset-x-0 h-1 rounded-xs bg-line" />
        <View className="absolute inset-x-5.5 h-1">
          <View
            className="absolute inset-y-0 -left-5.5 rounded-xs bg-accent"
            style={{ right: `${100 - along(budget)}%` }}
          />
          {steps.map(({ monthlyTotalCentavos }) => (
            <Dot
              key={monthlyTotalCentavos}
              pesos={monthlyTotalCentavos / 100}
              within={monthlyTotalCentavos <= budget * 100}
              small={steps.length > MOST_LARGE_DOTS}
            />
          ))}
        </View>
        <Slider
          aria-label="What you can pay each month"
          aria-valuetext={anyBudget ? label : `${label} a month`}
          minimumValue={BUDGET.min}
          maximumValue={BUDGET.max}
          step={BUDGET.step}
          value={budget}
          onValueChange={(pesos) => change({ budget: pesos })}
          minimumTrackTintColor="transparent"
          maximumTrackTintColor="transparent"
          thumbImage={require("../../assets/icons/slider-thumb.png")}
          tapToSeek
        />
      </View>
      <View className="flex-row flex-wrap justify-between gap-x-4">
        <Text aria-live="polite" className="font-strong text-[15px] text-quiet">
          {prices ? homesLabel(homesWithin(prices, budget)) : " "}
        </Text>
        <Text className="font-sans text-[15px] text-quiet">
          Service fee included
        </Text>
      </View>
    </View>
  );
}

interface DotProps {
  pesos: number;
  within: boolean;
  small: boolean;
}

function Dot({ pesos, within, small }: DotProps) {
  const size = small ? "-top-0.5 -ml-1 size-2" : "-top-1.25 -ml-1.75 size-3.5";
  const color = within
    ? "bg-accent"
    : small
      ? "bg-line-dark"
      : "border-[2.5px] border-line-dark bg-white";

  return (
    <View
      className={`absolute rounded-full ${size} ${color}`}
      style={{ left: `${along(pesos)}%` }}
    />
  );
}

function along(pesos: number) {
  return ((pesos - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;
}
