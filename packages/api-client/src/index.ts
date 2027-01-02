import * as backend from "./generated";
import { createClient, createConfig } from "./generated/client";

export type {
  AdminMeResponse,
  CreateLandlordAccountRequest,
  HomeCard,
  HomeGroup,
  HomeMapResponse,
  HomePageResponse,
  HomePoint,
  HomeResponse,
  LandlordAccountResponse,
  LandlordMembership,
  MapArea,
  MeResponse,
  PhotoResponse,
  PlaceResponse,
  PriceStep,
  PriceStepsResponse,
  SavedHome,
  StatusResponse,
} from "./generated";

export type HomeFilters = NonNullable<backend.GetHomePricesData["query"]>;
export type HomeSearch = NonNullable<backend.FindHomesData["query"]>;
export type HomeMapSearch = NonNullable<backend.GetHomesOnMapData["query"]>;

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null>;
}

export type ApiClient = ReturnType<typeof createApiClient>;

export type PersonState =
  | { state: "signed-in"; email: string }
  | { state: "signed-out" }
  | { state: "unavailable" };

export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly status: number,
    readonly title: string,
    readonly errors?: Record<string, string>,
    options?: ErrorOptions,
  ) {
    super(title, options);
  }
}

export function createApiClient({ baseUrl, getAccessToken }: ApiClientOptions) {
  const client = createClient(
    createConfig({
      baseUrl,
      parseAs: "json",
      auth: async () => (await getAccessToken?.()) ?? undefined,
    }),
  );

  return {
    getStatus: () => bodyOf(backend.getStatus({ client })),
    getMe: () => bodyOf(backend.getMe({ client })),
    getAdminMe: () => bodyOf(backend.getAdminMe({ client })),
    createLandlordAccount: (body: backend.CreateLandlordAccountRequest) =>
      bodyOf(backend.createLandlordAccount({ client, body })),
    getLandlordAccount: (id: string) =>
      bodyOf(backend.getLandlordAccount({ client, path: { id } })),
    searchPlaces: (query: string, signal?: AbortSignal) =>
      bodyOf(backend.searchPlaces({ client, query: { query }, signal })),
    getPlace: (code: string) =>
      bodyOf(backend.getPlace({ client, path: { code } })),
    findHomes: (query?: HomeSearch, signal?: AbortSignal) =>
      bodyOf(backend.findHomes({ client, query, signal })),
    getHomePrices: (query?: HomeFilters, signal?: AbortSignal) =>
      bodyOf(backend.getHomePrices({ client, query, signal })),
    getHomesOnMap: (query?: HomeMapSearch) =>
      bodyOf(backend.getHomesOnMap({ client, query })),
    getHomeDirectory: () => bodyOf(backend.getHomeDirectory({ client })),
    getHome: (id: string, signal?: AbortSignal) =>
      bodyOf(backend.getHome({ client, path: { id }, signal })),
    getSavedHomes: () => bodyOf(backend.getSavedHomes({ client })),
    getSavedHomeIds: () => bodyOf(backend.getSavedHomeIds({ client })),
    saveHome: async (id: string) => {
      await bodyOf(backend.saveHome({ client, path: { id } }));
    },
    removeSavedHome: async (id: string) => {
      await bodyOf(backend.removeSavedHome({ client, path: { id } }));
    },
  };
}

export async function loadPerson(
  load: () => Promise<{ email: string }>,
): Promise<PersonState> {
  try {
    const { email } = await load();
    return { state: "signed-in", email };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { state: error.status === 401 ? "signed-out" : "unavailable" };
  }
}

interface Reply<T> {
  data?: T;
  error?: unknown;
  response?: Response;
}

async function bodyOf<T>(call: Promise<Reply<T>>): Promise<T> {
  const { data, error, response } = await call;
  if (data !== undefined) return data;

  if (!response || response.ok) {
    throw new ApiError(0, "Could not reach the server", undefined, {
      cause: error,
    });
  }
  const { title, errors } = error as Partial<ApiError>;
  throw new ApiError(response.status, title ?? "Request failed", errors);
}
