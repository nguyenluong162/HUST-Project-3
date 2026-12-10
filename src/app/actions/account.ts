"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { confirmParentConsent, requestParentConsent } from "@/lib/account/consent";
import { profileInput, saveProfile } from "@/lib/account/profile";
import { AppError } from "@/lib/errors";
import { getCurrentUser } from "@/lib/session";

export interface ActionState {
  error?: string;
  ok?: string;
}

/** Lưu hồ sơ học tập (trang /bat-dau). */
export async function saveProfileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");

  const parsed = profileInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Thông tin chưa hợp lệ." };

  try {
    await saveProfile(user.id, user.email, parsed.data, user.termsAccepted);
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
  redirect("/");
}

export async function resendConsentAction(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  try {
    await requestParentConsent(user.id);
    refresh(); // cập nhật trạng thái "chưa gửi được email" trên trang
    return { ok: "Đã gửi lại email cho bố mẹ." };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export async function confirmConsentAction(token: string): Promise<ActionState> {
  try {
    const status = await confirmParentConsent(token);
    return status === "confirmed" ? { ok: "confirmed" } : { error: "Link đã hết hạn. Hãy nhờ con gửi lại email." };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}
