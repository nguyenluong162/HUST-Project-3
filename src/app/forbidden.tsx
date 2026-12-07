import { ForbiddenNotice } from "@/components/forbidden-notice";

/** Hiện khi trang gọi forbidden() (ví dụ trang quản trị với người không phải admin). */
export default function Forbidden() {
  return <ForbiddenNotice />;
}
