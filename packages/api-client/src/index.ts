import { ApiError } from "./api-error";
import * as backend from "./generated";
import { createClient, createConfig } from "./generated/client";

export { ApiError } from "./api-error";
export type {
  AdminHomeResponse,
  AdminLandlordResponse,
  AdminMeResponse,
  ApprovedVersion,
  CreateLandlordAccountRequest,
  DocumentResponse,
  HomeCard,
  HomeDetails,
  HomeGroup,
  HomeMapResponse,
  HomePageResponse,
  HomePoint,
  HomeResponse,
  HomeReviewCard,
  HomeReviewPageResponse,
  HomeTerms,
  LandlordAccountResponse,
  LandlordHomeCard,
  LandlordHomePageResponse,
  LandlordHomeResponse,
  LandlordMembership,
  LandlordReviewCard,
  LandlordReviewPageResponse,
  MapArea,
  MeResponse,
  PhotoResponse,
  PlaceResponse,
  PriceStep,
  PriceStepsResponse,
  SavedHome,
  StatusResponse,
  VerificationResponse,
} from "./generated";
export { joined, messageFor, type Problem, problemOf } from "./problem";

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

const passedOn = ({ body, headers, signal }: Request) => ({
  body: body as never,
  headers: { "Content-Type": headers.get("content-type") },
  signal,
  ...{ bodySerializer: null, duplex: "half" },
});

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
    getHomeReviews: (after?: string) =>
      bodyOf(backend.getHomeReviews({ client, query: { after } })),
    getHomeForAdmin: (id: string) =>
      bodyOf(backend.getHomeForAdmin({ client, path: { id } })),
    approveHome: (id: string, body: backend.ApproveHomeRequest) =>
      bodyOf(backend.approveHome({ client, path: { id }, body })),
    returnHome: (id: string, body: backend.ReturnHomeRequest) =>
      bodyOf(backend.returnHome({ client, path: { id }, body })),
    removeHomeAsAdmin: (id: string, body: backend.RemoveHomeRequest) =>
      bodyOf(backend.removeHomeAsAdmin({ client, path: { id }, body })),
    openHomeProof: (id: string, documentId: string) =>
      fileOf(
        backend.openHomeProof({
          client,
          path: { id, documentId },
          parseAs: "stream",
        }),
      ),
    getLandlordReviews: (after?: string) =>
      bodyOf(backend.getLandlordReviews({ client, query: { after } })),
    getLandlordForAdmin: (id: string) =>
      bodyOf(backend.getLandlordForAdmin({ client, path: { id } })),
    approveLandlord: (id: string, body: backend.ApproveLandlordRequest) =>
      bodyOf(backend.approveLandlord({ client, path: { id }, body })),
    returnLandlord: (id: string, body: backend.ReturnLandlordRequest) =>
      bodyOf(backend.returnLandlord({ client, path: { id }, body })),
    openIdentityDocument: (id: string, documentId: string) =>
      fileOf(
        backend.openIdentityDocument({
          client,
          path: { id, documentId },
          parseAs: "stream",
        }),
      ),
    createLandlordAccount: (body: backend.CreateLandlordAccountRequest) =>
      bodyOf(backend.createLandlordAccount({ client, body })),
    getLandlordAccount: (id: string) =>
      bodyOf(backend.getLandlordAccount({ client, path: { id } })),
    searchPlaces: (query: string, signal?: AbortSignal) =>
      bodyOf(backend.searchPlaces({ client, query: { query }, signal })),
    getPlace: (code: string) =>
      bodyOf(backend.getPlace({ client, path: { code } })),
    getBarangays: (code: string) =>
      bodyOf(backend.getBarangays({ client, path: { code } })),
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
    startHome: (accountId: string) =>
      bodyOf(backend.startHome({ client, path: { accountId } })),
    getLandlordHomes: (accountId: string, after?: string) =>
      bodyOf(
        backend.getLandlordHomes({
          client,
          path: { accountId },
          query: { after },
        }),
      ),
    getLandlordHome: (id: string) =>
      bodyOf(backend.getLandlordHome({ client, path: { id } })),
    changeHomeDetails: (id: string, body: backend.HomeDetails) =>
      bodyOf(backend.changeHomeDetails({ client, path: { id }, body })),
    changeHomeTerms: (id: string, body: backend.HomeTerms) =>
      bodyOf(backend.changeHomeTerms({ client, path: { id }, body })),
    submitHome: (id: string) =>
      bodyOf(backend.submitHome({ client, path: { id } })),
    withdrawHome: (id: string) =>
      bodyOf(backend.withdrawHome({ client, path: { id } })),
    pauseHome: (id: string) =>
      bodyOf(backend.pauseHome({ client, path: { id } })),
    resumeHome: (id: string) =>
      bodyOf(backend.resumeHome({ client, path: { id } })),
    markHomeRented: (id: string) =>
      bodyOf(backend.markHomeRented({ client, path: { id } })),
    removeHome: async (id: string) => {
      await bodyOf(backend.removeHome({ client, path: { id } }));
    },
    addHomePhoto: (id: string, file: Blob) =>
      bodyOf(backend.addHomePhoto({ client, path: { id }, body: { file } })),
    passHomePhotoOn: (id: string, upload: Request) =>
      bodyOf(
        backend.addHomePhoto({ client, path: { id }, ...passedOn(upload) }),
      ),
    reorderHomePhotos: async (id: string, photoIds: string[]) => {
      await bodyOf(
        backend.reorderHomePhotos({ client, path: { id }, body: { photoIds } }),
      );
    },
    deleteHomePhoto: async (id: string, photoId: string) => {
      await bodyOf(backend.deleteHomePhoto({ client, path: { id, photoId } }));
    },
    passHomeProofOn: (id: string, upload: Request) =>
      bodyOf(
        backend.addHomeProof({ client, path: { id }, ...passedOn(upload) }),
      ),
    deleteHomeProof: async (id: string, documentId: string) => {
      await bodyOf(
        backend.deleteHomeProof({ client, path: { id, documentId } }),
      );
    },
    getVerification: (accountId: string) =>
      bodyOf(backend.getVerification({ client, path: { id: accountId } })),
    passIdentityDocumentOn: (accountId: string, upload: Request) =>
      bodyOf(
        backend.addIdentityDocument({
          client,
          path: { id: accountId },
          ...passedOn(upload),
        }),
      ),
    deleteIdentityDocument: async (accountId: string, documentId: string) => {
      await bodyOf(
        backend.deleteIdentityDocument({
          client,
          path: { id: accountId, documentId },
        }),
      );
    },
    submitVerification: (accountId: string) =>
      bodyOf(backend.submitVerification({ client, path: { id: accountId } })),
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
    throw new ApiError(0, "Could not reach the server", undefined, undefined, {
      cause: error,
    });
  }
  const { title, errors, detail } = error as Partial<ApiError>;
  throw new ApiError(
    response.status,
    title ?? "Request failed",
    errors,
    detail,
  );
}

async function fileOf(call: Promise<Reply<unknown>>): Promise<Response> {
  await bodyOf(call);
  const { response } = await call;
  return response as Response;
}
