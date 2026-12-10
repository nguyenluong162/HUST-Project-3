import Link from "next/link";
import { TERMS_DRAFT, TERMS_VERSION } from "@/lib/account/terms";

/** Khung chung cho /dieu-khoan và /quyen-rieng-tu (A3). Trang công khai, không cần đăng nhập. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const contact = process.env.SUPPORT_EMAIL;
  return (
    <main className="page-narrow flex flex-1 flex-col py-12">
      <p className="display mb-6 text-[1.375rem]">
        <Link href="/">
          Gia sư <span className="text-signal">Toán</span>
        </Link>
      </p>
      <h1 className="display text-[2.25rem]">{title}</h1>
      <p className="mb-6 mt-2 text-sm text-ink-soft">Phiên bản {TERMS_VERSION}</p>
      {TERMS_DRAFT && (
        <p role="note" className="alert mb-6">
          Bản nháp, đang chờ bộ phận pháp lý duyệt. Nội dung có thể thay đổi; khi đổi, bạn sẽ được hỏi đồng ý lại.
        </p>
      )}
      <div className="legal flex flex-col gap-5 text-[0.9375rem] leading-relaxed [&_h2]:display [&_h2]:mt-2 [&_h2]:text-[1.375rem] [&_ul]:list-[square] [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:marker:text-signal">
        {children}
        <h2>Liên hệ</h2>
        <p>
          {contact ? (
            <>
              Câu hỏi, yêu cầu xem, sửa hoặc xoá dữ liệu: gửi email tới{" "}
              <a href={`mailto:${contact}`} className="link">
                {contact}
              </a>
              .
            </>
          ) : (
            "Câu hỏi, yêu cầu xem, sửa hoặc xoá dữ liệu: liên hệ quản trị viên của dịch vụ."
          )}
        </p>
      </div>
      <p className="mt-8 text-sm">
        <Link href="/dieu-khoan" className="link">
          Điều khoản sử dụng
        </Link>
        {" · "}
        <Link href="/quyen-rieng-tu" className="link">
          Chính sách quyền riêng tư
        </Link>
      </p>
    </main>
  );
}
