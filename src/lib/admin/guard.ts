import "server-only";
import { forbidden, redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import { getCurrentUser, type CurrentUser } from "@/lib/session";

/**
 * Quyền quản trị: chỉ vai trò `admin` (gán bằng `npm run admin -- role <email> admin`).
 * Ba lớp: proxy.ts trả 403 trước khi render; trang gọi requireAdminPage; API gọi requireAdminApi.
 */
export function isAdmin(user: Pick<CurrentUser, "role"> | null | undefined) {
  return user?.role === "admin";
}

/** Trong trang quản trị: chưa đăng nhập → /dang-nhap; không phải admin → giao diện 403 (forbidden.tsx). */
export async function requireAdminPage(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  if (!isAdmin(user)) forbidden();
  return user;
}

/** Trong API quản trị: 401 nếu chưa đăng nhập, 403 nếu không phải admin. */
export async function requireAdminApi(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("unauthenticated", 401, "Bạn cần đăng nhập.");
  if (!isAdmin(user)) throw new AppError("forbidden", 403, "Bạn không có quyền quản trị.");
  return user;
}
