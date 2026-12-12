"use server";

import { refresh } from "next/cache";
import { requireAdminApi } from "@/lib/admin/guard";
import { createTopic, setTopicHidden, updateTopic } from "@/lib/curriculum/service";
import { AppError } from "@/lib/errors";

export interface TopicActionState {
  error?: string;
  ok?: string;
}

/** Mỗi action tự kiểm tra quyền admin (server action là endpoint POST công khai), lỗi nghiệp vụ trả về form. */
async function run(fn: () => Promise<string>): Promise<TopicActionState> {
  try {
    await requireAdminApi();
    const ok = await fn();
    refresh();
    return { ok };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export async function updateTopicAction(id: string, _prev: TopicActionState, form: FormData) {
  return run(async () => {
    await updateTopic(id, { chapter: form.get("chapter"), lessonNo: form.get("lessonNo"), title: form.get("title") });
    return "Đã lưu.";
  });
}

/** Ẩn / hiện lại, chọn bằng trường `op`. */
export async function hideTopicAction(id: string, _prev: TopicActionState, form: FormData) {
  return run(async () => {
    const hide = form.get("op") === "hide";
    await setTopicHidden(id, hide);
    return hide ? "Đã ẩn bài." : "Đã dùng lại bài.";
  });
}

export async function createTopicAction(_prev: TopicActionState, form: FormData) {
  return run(async () => {
    await createTopic({
      grade: form.get("grade"),
      chapter: form.get("chapter"),
      lessonNo: form.get("lessonNo"),
      title: form.get("title"),
    });
    return "Đã thêm bài.";
  });
}
