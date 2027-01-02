import { type ApiClient, ApiError } from "@upatayo/api-client";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";

type Context = RouteContext<"/api/saved/[id]">;

export function PUT(request: Request, context: Context) {
  return change(request, context, (backend, id) => backend.saveHome(id));
}

export function DELETE(request: Request, context: Context) {
  return change(request, context, (backend, id) => backend.removeSavedHome(id));
}

async function change(
  request: Request,
  { params }: Context,
  send: (backend: ApiClient, id: string) => Promise<void>,
) {
  if (!auth().isFromOurPages(request)) return reply(403);

  const { id } = await params;
  try {
    await send(api(), id);
    return reply(204);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return reply(error.status || 503);
  }
}

function reply(status: number) {
  return new Response(null, { status });
}
