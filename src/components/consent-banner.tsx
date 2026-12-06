import Link from "next/link";

/** Học sinh dưới 16 tuổi chưa có phụ huynh đồng ý (FR-AUTH-06). */
export function ConsentBanner({ parentEmail }: { parentEmail: string | null }) {
  return (
    <div role="status" className="mb-5 rounded-xl border border-line bg-accent-soft px-4 py-3 text-sm">
      <p className="font-semibold">Đang chờ bố mẹ đồng ý</p>
      <p className="text-muted">
        Mình đã gửi email tới {parentEmail ?? "bố mẹ bạn"}. Trong lúc chờ, bạn vẫn gõ đề để học được, nhưng chưa gửi
        ảnh được. <Link href="/tai-khoan" className="text-accent underline-offset-4 hover:underline">Gửi lại email</Link>
      </p>
    </div>
  );
}
