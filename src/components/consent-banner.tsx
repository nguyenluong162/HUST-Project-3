import Link from "next/link";

/** Học sinh dưới 16 tuổi chưa có phụ huynh đồng ý (FR-AUTH-06). */
export function ConsentBanner({ parentEmail }: { parentEmail: string | null }) {
  return (
    <div role="status" className="mb-6 border-2 border-warn bg-warn-wash px-4 py-3 text-sm">
      <p className="font-bold">Đang chờ bố mẹ đồng ý</p>
      <p className="mt-1">
        Mình đã gửi email tới <strong>{parentEmail ?? "bố mẹ bạn"}</strong>. Trong lúc chờ, bạn vẫn gõ đề để học được,
        nhưng chưa gửi ảnh được.{" "}
        <Link href="/tai-khoan" className="link">
          Gửi lại email
        </Link>
      </p>
    </div>
  );
}
