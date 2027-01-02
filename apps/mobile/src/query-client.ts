import {
  focusManager,
  onlineManager,
  QueryClient,
} from "@tanstack/react-query";
import { ApiError } from "@upatayo/api-client";
import { addNetworkStateListener, getNetworkStateAsync } from "expo-network";
import { AppState } from "react-native";

const MINUTE = 60_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * MINUTE,
      gcTime: 30 * MINUTE,
      retry: (failures, error) => failures < 2 && !isRefusal(error),
    },
  },
});

onlineManager.setEventListener((setOnline) => {
  const update = ({ isConnected }: { isConnected?: boolean }) =>
    setOnline(isConnected !== false);

  getNetworkStateAsync().then(update, () => {});
  const listener = addNetworkStateListener(update);
  return () => listener.remove();
});

AppState.addEventListener("change", (state) => {
  focusManager.setFocused(state === "active");
});

export function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}
