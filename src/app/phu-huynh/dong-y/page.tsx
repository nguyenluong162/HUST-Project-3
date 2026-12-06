import { Suspense } from "react";
import { getConsentRequest } from "@/lib/account/consent";
import { ConfirmButton } from "./confirm-button";

/** Phụ huynh mở link trong email để đồng ý (FR-AUTH-06). Không cần đăng nhập. */
export default function ParentConsentPage({ searchParams }: PageProps<"/phu-huynh/dong-y">) {
  return (
    <main className="page-narrow flex flex-1 flex-col py-12">
      <p className="display mb-6 text-[1.375rem]">
        Gia sư <span className="text-signal">Toán</span>
      </p>
      <h1 className="display mb-6 text-[2.25rem]">Phụ huynh đồng ý</h1>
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
    <div className="panel flex flex-col gap-4 p-5 text-[0.9375rem]">
      <p>
        <strong>{req.childName || req.childEmail}</strong> ({req.childEmail}
        {req.grade ? `, lớp ${req.grade}` : ""}) xin phép dùng Gia sư Toán AI.
      </p>
      <ul className="list-[square] space-y-2 pl-5 marker:text-signal">
        <li>Gia sư hướng dẫn giải bài Toán từng bước theo SGK Kết nối tri thức, gợi ý trước khi đưa lời giải.</li>
        <li>Chúng tôi lưu đề bài, bài làm và tin nhắn của con để hỗ trợ việc học. Ảnh đề bài chỉ dùng để đọc chữ.</li>
        <li>AI có thể sai, con nên kiểm tra lại kết quả.</li>
      </ul>
      <ConfirmButton token={t} />
    </div>
  );
}
