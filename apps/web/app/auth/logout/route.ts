import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export function POST(request: NextRequest) {
  return auth().logout(request);
}
