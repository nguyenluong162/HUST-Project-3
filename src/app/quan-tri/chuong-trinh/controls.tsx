"use client";

import { useActionState } from "react";
import type { TopicActionState } from "./actions";

type Action = (prev: TopicActionState, form: FormData) => Promise<TopicActionState>;

function Result({ state }: { state: TopicActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-semibold text-bad">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-semibold text-ok">{state.ok}</p>;
  return null;
}

/** Ô nhập tên chương có gợi ý các chương sẵn có của lớp (datalist), vẫn gõ được chương mới. */
function ChapterField({ defaultValue, listId }: { defaultValue?: string; listId: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="field-label">Chương / chủ đề</span>
      <input name="chapter" required minLength={2} maxLength={200} defaultValue={defaultValue} list={listId} className="field" />
    </label>
  );
}

/** Sửa số bài, tên bài, chương. */
export function TopicEditForm({
  initial,
  chapterListId,
  action: act,
}: {
  initial: { chapter: string; lessonNo: number; title: string };
  chapterListId: string;
  action: Action;
}) {
  const [state, action, pending] = useActionState<TopicActionState, FormData>(act, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <ChapterField defaultValue={initial.chapter} listId={chapterListId} />
      <div className="grid gap-3 sm:grid-cols-[7rem_1fr]">
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Số bài</span>
          <input name="lessonNo" type="number" required min={1} max={200} defaultValue={initial.lessonNo} className="field" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Tên bài</span>
          <input name="title" required minLength={2} maxLength={200} defaultValue={initial.title} className="field" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-sm btn-ink">
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

/** Ẩn khỏi phân loại và tạo đề, hoặc dùng lại. */
export function TopicHideButton({ hidden, action: act }: { hidden: boolean; action: Action }) {
  const [state, action, pending] = useActionState<TopicActionState, FormData>(act, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" name="op" value={hidden ? "show" : "hide"} disabled={pending} className={`btn btn-sm ${hidden ? "" : "border-bad text-bad"}`}>
        {hidden ? "Dùng lại bài" : "Ẩn bài"}
      </button>
      <Result state={state} />
    </form>
  );
}

/** Thêm bài vào lớp đang xem. */
export function TopicCreateForm({ grade, nextLessonNo, chapterListId, action: act }: { grade: number; nextLessonNo: number; chapterListId: string; action: Action }) {
  const [state, action, pending] = useActionState<TopicActionState, FormData>(act, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="grade" value={grade} />
      <ChapterField listId={chapterListId} />
      <div className="grid gap-3 sm:grid-cols-[7rem_1fr]">
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Số bài</span>
          <input name="lessonNo" type="number" required min={1} max={200} defaultValue={nextLessonNo} className="field" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Tên bài</span>
          <input name="title" required minLength={2} maxLength={200} className="field" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-sm btn-ink">
          {pending ? "Đang thêm…" : "Thêm bài"}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}
