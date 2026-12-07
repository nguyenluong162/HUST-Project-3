import Link from "next/link";

/**
 * Học sinh dưới 16 tuổi chưa có phụ huynh đồng ý (FR-AUTH-06).
 * `sent`: có link xin đồng ý còn hạn đã gửi tới email phụ huynh hiện tại.
 */
export function ConsentBanner({ parentEmail, sent }: { parentEmail: string | null; sent: boolean }) {
  const to = <strong>{parentEmail ?? "bố mẹ bạn"}</strong>;
  return (
    <div role="status" className="mb-6 border-2 border-warn bg-warn-wash px-4 py-3 text-sm">
      <p className="font-bold">{sent ? "Đang chờ bố mẹ đồng ý" : "Chưa gửi được email cho bố mẹ"}</p>
      <p className="mt-1">
        {sent ? <>Mình đã gửi email tới {to}.</> : <>Email xin phép tới {to} chưa gửi đi được.</>} Trong lúc chờ, bạn
        vẫn gõ đề để học được, nhưng chưa gửi ảnh được.{" "}
        <Link href="/tai-khoan" className="link">
          Gửi lại email
        </Link>
      </p>
    </div>
  );
}
