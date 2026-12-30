import * as SecureStore from "expo-secure-store";
import type { SessionStore } from "./session";

const KEY = "refresh-token";
const options = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const refreshTokenStore: SessionStore = {
  read: () => SecureStore.getItemAsync(KEY, options),
  write: (refreshToken) => SecureStore.setItemAsync(KEY, refreshToken, options),
  clear: () => SecureStore.deleteItemAsync(KEY, options),
};
