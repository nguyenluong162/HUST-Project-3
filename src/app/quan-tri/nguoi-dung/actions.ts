"use server";

import { refresh } from "next/cache";
import { requireAdminApi } from "@/lib/admin/guard";
import { parseDuration } from "@/lib/admin/user-params";
import { lockUser, setPlan, setRole, unlockUser, type Role } from "@/lib/admin/users";
import { AppError } from "@/lib/errors";

export interface AdminActionState {
  error?: string;
  ok?: string;
}

/** Mỗi action tự kiểm tra quyền admin (server action là endpoint POST công khai), lỗi nghiệp vụ trả về form. */
async function run(fn: (adminId: string) => Promise<string>): Promise<AdminActionState> {
  try {
    const admin = await requireAdminApi();
    const ok = await fn(admin.id);
    refresh();
    return { ok };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

/** Khoá (cần lý do) hoặc mở khoá, chọn bằng trường `op`; một action để form giữ thông báo sau khi trang làm mới. */
export async function lockAction(userId: string, _prev: AdminActionState, form: FormData) {
  return run(async (adminId) => {
    if (form.get("op") === "unlock") {
      await unlockUser(adminId, userId);
      return "Đã mở khoá tài khoản.";
    }
    await lockUser(adminId, userId, String(form.get("reason") ?? ""));
    return "Đã khoá tài khoản và đăng xuất khỏi mọi thiết bị.";
  });
}

export async function planAction(userId: string, _prev: AdminActionState, form: FormData) {
  return run(async (adminId) => {
    if (form.get("plan") === "free") {
      await setPlan(adminId, userId, "free");
      return "Đã kết thúc Premium.";
    }
    const days = parseDuration(form.get("duration"));
    if (days === undefined) throw new AppError("bad_duration", 400, "Hãy chọn thời hạn Premium.");
    await setPlan(adminId, userId, "premium", days);
    return days ? `Đã gán Premium ${days} ngày.` : "Đã gán Premium không hết hạn.";
  });
}

export async function roleAction(userId: string, _prev: AdminActionState, form: FormData) {
  return run(async (adminId) => {
    await setRole(adminId, userId, String(form.get("role")) as Role);
    return "Đã đổi vai trò.";
  });
}
