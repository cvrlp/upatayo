import { passUpload } from "@/lib/pass-upload";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/uploads/homes/[id]/proof">,
) {
  const { id } = await params;
  return passUpload(request, (api) => api.passHomeProofOn(id, request));
}
