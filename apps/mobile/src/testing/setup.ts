jest.mock("expo-network", () => ({
  getNetworkStateAsync: async () => ({ isConnected: true }),
  addNetworkStateListener: () => ({ remove: () => {} }),
}));

jest.mock("uniwind", () => ({
  Uniwind: { updateInsets: () => {} },
  withUniwind: (component: unknown) => component,
}));
