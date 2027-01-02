import { passUpload } from "@/lib/pass-upload";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/uploads/homes/[id]/photos">,
) {
  const { id } = await params;
  return passUpload(request, (api) => api.passHomePhotoOn(id, request));
}
