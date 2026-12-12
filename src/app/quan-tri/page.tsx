import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { adminOverview } from "@/lib/admin/overview";

export const metadata: Metadata = { title: "Quản trị – Gia sư AI", robots: { index: false } };

/** Trang quản trị (C1). Chỉ admin: proxy.ts trả 403 trước, trang kiểm tra lại bằng forbidden(). */
export default function AdminPage() {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content />
        </Suspense>
      </main>
    </AppShell>
  );
}

const nf = new Intl.NumberFormat("vi-VN");

async function Content() {
  await requireAdminPage();
  const o = await adminOverview();
  const errRate = o.ai.calls24h ? (o.ai.errors24h / o.ai.calls24h) * 100 : 0;

  return (
    <>
      <h1 className="display text-[2.25rem] sm:text-5xl">Quản trị</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Tình hình hệ thống và các việc cần xem lại.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Người dùng" href="/quan-tri/nguoi-dung" hrefLabel="Quản lý người dùng">
          <Row label="Tổng số tài khoản" value={nf.format(o.users.total)} />
          <Row label="Mới trong 7 ngày" value={nf.format(o.users.new7d)} />
          <Row label="Đang dùng Premium" value={nf.format(o.users.premium)} />
          <Row label="Quản trị viên" value={nf.format(o.users.admins)} />
          <Row label="Đang bị khoá" value={nf.format(o.users.locked)} />
        </Section>

        <Section title="Phản hồi cần xem" href="/quan-tri/phan-hoi" hrefLabel="Xem phản hồi">
          <Row label="Đánh giá không hữu ích chờ xem" value={nf.format(o.feedback.negativePending)} alert={o.feedback.negativePending > 0} />
          <Row label="Đánh giá hữu ích (7 ngày)" value={nf.format(o.feedback.positive7d)} />
          <Row label="Câu trắc nghiệm bị báo sai chờ xem" value={nf.format(o.reportedQuestions)} alert={o.reportedQuestions > 0} />
          <Row label="Câu hỏi bị kiểm duyệt chặn (7 ngày)" value={nf.format(o.moderation7d)} alert={o.moderation7d > 0} />
        </Section>

        <Section title="AI trong 24 giờ" href="/quan-tri/su-dung" hrefLabel="Xem log sử dụng">
          <Row label="Số lời gọi" value={nf.format(o.ai.calls24h)} />
          <Row label="Tỉ lệ lỗi" value={`${errRate.toFixed(1)}%`} alert={errRate >= 5} />
          <Row label="Độ trễ trung vị" value={o.ai.p50LatencyMs == null ? "–" : `${nf.format(o.ai.p50LatencyMs)} ms`} />
        </Section>

        <Section title="Lỗi máy chủ" href="/quan-tri/loi" hrefLabel="Xem lỗi">
          <Row label="Trong 24 giờ" value={nf.format(o.serverErrors24h)} alert={o.serverErrors24h > 0} />
        </Section>

        <Section title="Danh mục SGK" href="/quan-tri/chuong-trinh" hrefLabel="Quản lý danh mục">
          <Row label="Bài đang dùng" value={nf.format(o.curriculum.active)} />
          <Row label="Bài đã ẩn" value={nf.format(o.curriculum.hidden)} />
        </Section>
      </div>
    </>
  );
}

function Section(props: { title: string; soon?: string; note?: string; href?: string; hrefLabel?: string; children?: ReactNode }) {
  const { title, soon, note, href, hrefLabel, children } = props;
  return (
    <section className="panel flex flex-col">
      <div className="flex h-12 items-center justify-between gap-2 border-b-2 border-ink px-3">
        <h2 className="display text-lg">{title}</h2>
        {soon && <span className="tag border-rule text-ink-soft">Sắp có · {soon}</span>}
      </div>
      {children && <dl>{children}</dl>}
      {note && <p className="mt-auto border-t-2 border-rule px-3 py-2 text-xs text-ink-soft">{note}</p>}
      {href && (
        <Link href={href} className="mt-auto flex h-12 items-center justify-between border-t-2 border-ink px-3 text-sm font-semibold hover:bg-wash">
          {hrefLabel ?? "Xem"} <span aria-hidden>→</span>
        </Link>
      )}
    </section>
  );
}

function Row({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-3 [&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
      <dt className="text-sm">{label}</dt>
      <dd className={`display text-xl ${alert ? "text-bad" : ""}`}>{value}</dd>
    </div>
  );
}
