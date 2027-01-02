import { passUpload } from "@/lib/pass-upload";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/uploads/landlords/[id]/identity">,
) {
  const { id } = await params;
  return passUpload(request, (api) => api.passIdentityDocumentOn(id, request));
}
