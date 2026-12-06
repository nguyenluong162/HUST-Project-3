import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Kiểm tra lạc quan: chưa có cookie phiên thì chuyển sang /dang-nhap.
 * Đây không phải kiểm tra bảo mật; mỗi trang và API vẫn tự xác thực phiên.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/dang-nhap", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/giai/:path*", "/hoi-dap", "/trac-nghiem/:path*", "/bat-dau", "/tai-khoan"],
};
