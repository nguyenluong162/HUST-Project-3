import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

/**
 * Người dùng khách tạm thời, nhận diện bằng cookie ngẫu nhiên.
 * Thay thế bằng đăng nhập thật khi làm FR-AUTH-01.
 */
const COOKIE = "gs_guest";
const MAX_AGE = 60 * 60 * 24 * 180; // 180 ngày

function guestEmail(token: string) {
  return `guest+${token}@guest.local`;
}

/** Đọc người dùng khách hiện tại (dùng được trong Server Component). */
export async function currentUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[0-9a-f-]{36}$/.test(token)) return null;
  const user = await db().user.findUnique({ where: { email: guestEmail(token) }, select: { id: true } });
  return user?.id ?? null;
}

/** Lấy hoặc tạo người dùng khách (chỉ dùng trong Route Handler / Server Function vì cần ghi cookie). */
export async function ensureUserId(): Promise<string> {
  const existing = await currentUserId();
  if (existing) return existing;

  const token = crypto.randomUUID();
  const user = await db().user.create({ data: { email: guestEmail(token) }, select: { id: true } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE,
    path: "/",
  });
  return user.id;
}
