import { handle, jsonError } from "@/lib/http";
import { requireApiUser } from "@/lib/session";
import { getSessionView } from "@/lib/solve/service";

export async function GET(_req: Request, ctx: RouteContext<"/api/solve/[id]">) {
  const { id } = await ctx.params;
  return handle(async () => {
    const user = await requireApiUser();
    const view = await getSessionView(user.id, id);
    return view ? Response.json(view) : jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
  });
}
