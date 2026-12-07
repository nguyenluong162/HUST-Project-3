import Link from "next/link";

/** Giao diện 403: không có quyền vào trang (dùng cho forbidden.tsx và trang proxy chuyển tới). */
export function ForbiddenNotice() {
  return (
    <main className="page flex flex-1 flex-col items-start justify-center gap-4 py-16">
      <p className="display text-6xl text-ink-soft" aria-hidden>
        403
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Không có quyền</h1>
      <p className="max-w-[60ch] text-[0.9375rem] text-ink-soft">
        Trang này chỉ dành cho quản trị viên. Nếu bạn cần quyền này, hãy liên hệ người quản lý hệ thống.
      </p>
      <Link href="/" className="btn btn-ink">
        Về trang chủ
      </Link>
    </main>
  );
}
