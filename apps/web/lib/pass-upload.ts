import { type ApiClient, ApiError, messageFor } from "@upatayo/api-client";
import { uploadApi } from "./api";
import { auth } from "./auth";

export async function passUpload(
  request: Request,
  send: (api: ApiClient) => Promise<unknown>,
) {
  if (!auth().isFromOurPages(request)) {
    return new Response(null, { status: 403 });
  }

  try {
    return Response.json(await send(uploadApi()), { status: 201 });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const { status, detail } = error;
    const isAboutTheFile = status === 400 || status === 409 || status === 413;
    const message = isAboutTheFile && detail ? detail : messageFor(status);
    return Response.json({ message }, { status: status || 503 });
  }
}
