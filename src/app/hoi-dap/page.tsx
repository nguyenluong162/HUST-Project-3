import Link from "next/link";
import { TutorChat } from "@/components/tutor-chat";

export default function AskPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <header className="mb-4 flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Hỏi đáp Toán</h1>
          <p className="text-sm text-muted">Hỏi bất kỳ kiến thức Toán nào bạn chưa hiểu.</p>
        </div>
        <Link href="/" className="text-sm text-accent underline-offset-4 hover:underline">
          Giải bài
        </Link>
      </header>
      <TutorChat />
    </main>
  );
}
