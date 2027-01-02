import { useWindowDimensions } from "react-native";

const EDGE = 20;
const GAP = 22;
const WIDEST_CARD = 440;

export function useCardGrid() {
  const { width } = useWindowDimensions();
  const space = width - 2 * EDGE;
  const columns = Math.ceil(space / WIDEST_CARD);

  return {
    cardWidth: (space - (columns - 1) * GAP) / columns,
    columns,
    rowStyle: columns > 1 && { gap: GAP },
  };
}

export const photoHeight = (cardWidth: number) => cardWidth * 0.92;
