import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { requirePageUser } from "@/lib/session";
import { getSessionView } from "@/lib/solve/service";
import { SolveWorkspace } from "./solve-workspace";

export default function SolvePage({ params }: PageProps<"/giai/[id]">) {
  return (
    <main className="page flex flex-1 flex-col py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang mở bài…</p>}>
        <SolveLoader params={params} />
      </Suspense>
    </main>
  );
}

async function SolveLoader({ params }: { params: PageProps<"/giai/[id]">["params"] }) {
  const { id } = await params;
  const user = await requirePageUser();
  const view = await getSessionView(user.id, id);
  if (!view) notFound();
  return (
    <>
      <AppHeader user={user} active="solve" />
      <SolveWorkspace initial={view} />
    </>
  );
}
