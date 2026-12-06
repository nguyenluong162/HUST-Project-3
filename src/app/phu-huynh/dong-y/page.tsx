import { Suspense } from "react";
import { getConsentRequest } from "@/lib/account/consent";
import { ConfirmButton } from "./confirm-button";

/** Phụ huynh mở link trong email để đồng ý (FR-AUTH-06). Không cần đăng nhập. */
export default function ParentConsentPage({ searchParams }: PageProps<"/phu-huynh/dong-y">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10">
      <h1 className="mb-4 text-xl font-semibold">Phụ huynh đồng ý</h1>
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Consent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Consent({ searchParams }: { searchParams: PageProps<"/phu-huynh/dong-y">["searchParams"] }) {
  const { token } = await searchParams;
  const t = typeof token === "string" ? token : "";
  const req = t ? await getConsentRequest(t) : null;

  if (!req) return <p className="text-sm">Link không hợp lệ. Hãy mở đúng link trong email.</p>;
  if (req.status === "confirmed") return <p className="text-sm">Bạn đã đồng ý trước đó. Cảm ơn bạn!</p>;
  if (req.status === "expired") {
    return <p className="text-sm">Link đã hết hạn. Hãy nhờ con vào mục Tài khoản để gửi lại email.</p>;
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p>
        <strong>{req.childName || req.childEmail}</strong> ({req.childEmail}
        {req.grade ? `, lớp ${req.grade}` : ""}) xin phép dùng Gia sư Toán AI.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-muted">
        <li>Gia sư hướng dẫn giải bài Toán từng bước theo SGK Kết nối tri thức, gợi ý trước khi đưa lời giải.</li>
        <li>Chúng tôi lưu đề bài, bài làm và tin nhắn của con để hỗ trợ việc học. Ảnh đề bài chỉ dùng để đọc chữ.</li>
        <li>AI có thể sai, con nên kiểm tra lại kết quả.</li>
      </ul>
      <ConfirmButton token={t} />
    </div>
  );
}
