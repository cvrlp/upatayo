import { ApiError } from "@upatayo/api-client";
import type { NextRequest } from "next/server";
import { api } from "@/lib/api";

const LONGEST_QUERY = 100;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query") ?? "";
  try {
    return Response.json(
      await api().searchPlaces(query.slice(0, LONGEST_QUERY)),
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return new Response(null, { status: 503 });
  }
}
