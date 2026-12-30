import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export function GET(request: NextRequest) {
  return auth().callback(request);
}
