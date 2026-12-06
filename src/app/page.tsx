import Link from "next/link";
import { SolveStart } from "./solve-start";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Gia sư Toán</h1>
          <p className="text-sm text-muted">Chụp hoặc nhập đề, mình sẽ gợi ý từng bước để bạn tự giải.</p>
        </div>
        <Link href="/hoi-dap" className="shrink-0 text-sm text-accent underline-offset-4 hover:underline">
          Hỏi đáp
        </Link>
      </header>
      <SolveStart />
    </main>
  );
}
