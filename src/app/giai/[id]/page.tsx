import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requirePageUser } from "@/lib/session";
import { getSessionView } from "@/lib/solve/service";
import { SolveWorkspace } from "./solve-workspace";

export default function SolvePage({ params }: PageProps<"/giai/[id]">) {
  return (
    <AppShell active="solve">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang mở bài…</p>}>
          <SolveLoader params={params} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function SolveLoader({ params }: { params: PageProps<"/giai/[id]">["params"] }) {
  const { id } = await params;
  const user = await requirePageUser();
  const view = await getSessionView(user.id, id);
  if (!view) notFound();
  return (
    <>
      <SolveWorkspace initial={view} />
    </>
  );
}
