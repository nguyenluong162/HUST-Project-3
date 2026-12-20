import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

/**
 * - Trang thường: kiểm tra lạc quan, chưa có cookie phiên thì chuyển sang /dang-nhap
 *   (không phải kiểm tra bảo mật; mỗi trang và API vẫn tự xác thực phiên).
 * - /quan-tri: kiểm tra phiên và vai trò thật trước khi render, để người không phải admin nhận mã 403
 *   (trang tự kiểm tra lần nữa bằng forbidden(), nhưng lúc đó đã stream nên mã HTTP là 200).
 */
export async function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/dang-nhap", request.url));
  }
  if (request.nextUrl.pathname.startsWith("/quan-tri")) {
    // Server action (POST có header Next-Action) của trang quản trị: trả thẳng 401/403,
    // không chuyển hướng hay viết lại trang (Next sẽ báo 409 "Server Action unavailable")
    const action = request.headers.has("next-action");
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return action ? new NextResponse(null, { status: 401 }) : NextResponse.redirect(new URL("/dang-nhap", request.url));
    }
    if ((session.user as { role?: string }).role !== "admin") {
      return action
        ? new NextResponse(null, { status: 403 })
        : NextResponse.rewrite(new URL("/khong-co-quyen", request.url), { status: 403 });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/giai/:path*",
    "/bai-giai",
    "/hoi-dap/:path*",
    "/trac-nghiem/:path*",
    "/bat-dau",
    "/tai-khoan",
    "/tien-do",
    "/quan-tri/:path*",
  ],
};
