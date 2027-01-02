import type { HomeCard } from "@upatayo/api-client";
import { openHome } from "@/lib/home";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/homes/[id]">,
) {
  const result = await openHome((await params).id);
  if (result.state !== "open") {
    return new Response(null, { status: result.state === "gone" ? 404 : 503 });
  }

  const { home } = result;
  const card: HomeCard = {
    id: home.id,
    spot: home.spot,
    title: home.title,
    bedrooms: home.bedrooms,
    floorAreaSqm: home.floorAreaSqm,
    furnishing: home.furnishing,
    petsAllowed: home.petsAllowed,
    monthlyTotalCentavos: home.monthlyTotalCentavos,
    photos: home.photos.slice(0, 1),
  };
  return Response.json(card);
}
