import { currentUserId } from "@/lib/guest";
import { handle, jsonError } from "@/lib/http";
import { nextHint } from "@/lib/solve/service";

export const maxDuration = 60;

/** Gợi ý mức tiếp theo (FR-SOLVE-07). */
export async function POST(_req: Request, ctx: RouteContext<"/api/solve/[id]/hint">) {
  const { id } = await ctx.params;
  const userId = await currentUserId();
  if (!userId) return jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
  return handle(async () => Response.json(await nextHint(userId, id)));
}
