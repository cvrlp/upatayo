import { ApiError } from "@upatayo/api-client";
import { api } from "@/lib/api";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/places/[code]/barangays">,
) {
  const { code } = await params;
  try {
    const barangays = await api().getBarangays(code);
    return Response.json(
      barangays.map(({ code, name, latitude, longitude }) => ({
        code,
        name,
        latitude,
        longitude,
      })),
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return new Response(null, { status: error.status || 503 });
  }
}
