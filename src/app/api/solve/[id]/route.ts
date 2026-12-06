import { currentUserId } from "@/lib/guest";
import { jsonError } from "@/lib/http";
import { getSessionView } from "@/lib/solve/service";

export async function GET(_req: Request, ctx: RouteContext<"/api/solve/[id]">) {
  const { id } = await ctx.params;
  const view = await getSessionView(await currentUserId(), id);
  return view ? Response.json(view) : jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
}
