import type { Metadata } from "next";
import { ForbiddenNotice } from "@/components/forbidden-notice";

export const metadata: Metadata = { title: "Không có quyền – Gia sư AI", robots: { index: false } };

/** Đích proxy.ts viết lại (rewrite) kèm mã 403 khi người không phải admin mở /quan-tri. */
export default function ForbiddenPage() {
  return <ForbiddenNotice />;
}
