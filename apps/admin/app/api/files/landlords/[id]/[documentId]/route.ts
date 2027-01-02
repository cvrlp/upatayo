import { passFile } from "@/lib/pass-file";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/files/landlords/[id]/[documentId]">,
) {
  const { id, documentId } = await params;
  return passFile(request, (api) => api.openIdentityDocument(id, documentId));
}
