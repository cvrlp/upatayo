import { ApiError } from "@upatayo/api-client";
import { uploadApi } from "@/lib/api";
import { auth } from "@/lib/auth";
import { messageFor } from "@/lib/problem";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/uploads/homes/[id]/photos">,
) {
  if (!auth().isFromOurPages(request)) {
    return new Response(null, { status: 403 });
  }

  const { id } = await params;
  try {
    const photo = await uploadApi().passHomePhotoOn(id, request);
    return Response.json(photo, { status: 201 });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const { status, detail } = error;
    const isAboutThePhoto = status === 400 || status === 409 || status === 413;
    const message = isAboutThePhoto && detail ? detail : messageFor(status);
    return Response.json({ message }, { status: status || 503 });
  }
}
