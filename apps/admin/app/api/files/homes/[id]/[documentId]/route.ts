import { passFile } from "@/lib/pass-file";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/files/homes/[id]/[documentId]">,
) {
  const { id, documentId } = await params;
  return passFile(request, (api) => api.openHomeProof(id, documentId));
}
