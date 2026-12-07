import { handle } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";
import { nextHint } from "@/lib/solve/service";

export const maxDuration = 60;

/** Gợi ý mức tiếp theo (FR-SOLVE-07). Không tính hạn mức: tối đa 3 gợi ý mỗi bài. */
export async function POST(_req: Request, ctx: RouteContext<"/api/solve/[id]/hint">) {
  const { id } = await ctx.params;
  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    return Response.json(await nextHint(user.id, id));
  });
}
