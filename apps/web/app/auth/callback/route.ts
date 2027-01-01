import { connection, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  await connection();
  return auth().callback(request);
}
