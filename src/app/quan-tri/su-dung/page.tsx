import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireAdminPage } from "@/lib/admin/guard";
import { usageReport, type UsageStats } from "@/lib/admin/usage";
import { MAX_RANGE_DAYS, parseUsageParams, purposeLabel, usageHref, type UsageParams } from "@/lib/admin/usage-params";

export const metadata: Metadata = { title: "Sử dụng AI – Quản trị", robots: { index: false } };

/** Log sử dụng AI (C4, FR-ADMIN-03): ?tu=&den=&model=&muc-dich=&nguoi-dung= */
export default function AdminUsagePage({ searchParams }: PageProps<"/quan-tri/su-dung">) {
  return (
    <AppShell active="admin">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

const nf = new Intl.NumberFormat("vi-VN");
const ms = (v: number | null) => (v == null ? "–" : `${nf.format(v)} ms`);
const pct = (s: UsageStats) => (s.calls ? `${((s.errors / s.calls) * 100).toFixed(1)}%` : "–");
const highErr = (s: UsageStats) => s.calls >= 10 && s.errors / s.calls >= 0.05;

async function Content({ searchParams }: { searchParams: PageProps<"/quan-tri/su-dung">["searchParams"] }) {
  await requireAdminPage();
  const p = parseUsageParams(await searchParams);
  const r = await usageReport(p);
  const filtered = Boolean(p.model || p.purpose || p.user);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/quan-tri" className="link">
          ← Quản trị
        </Link>
      </p>
      <h1 className="display text-[2.25rem] sm:text-5xl">Sử dụng AI</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">
        Số lời gọi, token, độ trễ và tỉ lệ lỗi theo ngày (giờ Việt Nam), model, mục đích và người dùng.
      </p>

      <Filters p={p} models={r.models} purposes={r.purposes} />

      {r.userNotFound && (
        <p role="alert" className="alert mb-4">
          Không có người dùng nào có email “{p.user}”.
        </p>
      )}

      <dl className="mb-6 grid grid-cols-2 gap-[2px] border-2 border-ink bg-ink sm:grid-cols-5">
        <Tile label="Lời gọi" value={nf.format(r.total.calls)} />
        <Tile label="Tỉ lệ lỗi" value={pct(r.total)} alert={highErr(r.total)} />
        <Tile label="Token vào / ra" value={`${nf.format(r.total.tokensIn)} / ${nf.format(r.total.tokensOut)}`} />
        <Tile label="Độ trễ trung vị" value={ms(r.total.p50)} />
        <Tile label="Độ trễ p95" value={ms(r.total.p95)} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Table title="Theo ngày" head="Ngày" rows={r.byDay.map((d) => ({ ...d, label: dayLabel(d.key) }))} className="lg:col-span-2" />
        <Table
          title="Theo model"
          head="Model"
          rows={r.byModel.map((d) => ({ ...d, label: <Link href={usageHref({ ...p, model: d.key })} className="link font-mono text-xs">{d.key}</Link> }))}
        />
        <Table
          title="Theo mục đích"
          head="Mục đích"
          rows={r.byPurpose.map((d) => ({
            ...d,
            label: <Link href={usageHref({ ...p, purpose: d.key })} className="link">{purposeLabel(d.key)}</Link>,
          }))}
        />
        <Table
          title="Người dùng gọi nhiều nhất"
          head="Người dùng"
          className="lg:col-span-2"
          rows={r.topUsers.map((d) => ({
            ...d,
            label: d.email ? (
              <span className="flex flex-col">
                <Link href={usageHref({ ...p, user: d.email })} className="link truncate">
                  {d.email}
                </Link>
                <Link href={`/quan-tri/nguoi-dung/${d.key}`} className="text-xs text-ink-soft hover:underline">
                  Xem tài khoản
                </Link>
              </span>
            ) : (
              <span className="text-ink-soft">(không gắn người dùng)</span>
            ),
          }))}
        />
      </div>

      {filtered && (
        <p className="mt-6 text-sm">
          <Link href={usageHref({ from: p.from, to: p.to })} className="link">
            Bỏ lọc model, mục đích, người dùng
          </Link>
        </p>
      )}
    </>
  );
}

function dayLabel(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

function Filters({ p, models, purposes }: { p: UsageParams; models: string[]; purposes: string[] }) {
  const field = "field h-12";
  // Giữ giá trị đang lọc trong ô chọn kể cả khi khoảng ngày mới không còn giá trị đó
  const modelOpts = p.model && !models.includes(p.model) ? [p.model, ...models] : models;
  const purposeOpts = p.purpose && !purposes.includes(p.purpose) ? [p.purpose, ...purposes] : purposes;
  return (
    <form action="/quan-tri/su-dung" className="panel mb-6 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] lg:items-end">
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Từ ngày</span>
        <input type="date" name="tu" defaultValue={p.from} className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Đến ngày</span>
        <input type="date" name="den" defaultValue={p.to} className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Model</span>
        <select name="model" defaultValue={p.model} className={field}>
          <option value="">Tất cả</option>
          {modelOpts.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Mục đích</span>
        <select name="muc-dich" defaultValue={p.purpose} className={field}>
          <option value="">Tất cả</option>
          {purposeOpts.map((m) => (
            <option key={m} value={m}>
              {purposeLabel(m)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Email người dùng</span>
        <input type="email" name="nguoi-dung" defaultValue={p.user} placeholder="Tất cả" className={field} />
      </label>
      <button type="submit" className="btn btn-primary h-12">
        Xem
      </button>
      <p className="text-xs text-ink-soft sm:col-span-2 lg:col-span-6">Xem tối đa {MAX_RANGE_DAYS} ngày một lần.</p>
    </form>
  );
}

function Tile({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className="flex flex-col gap-1 bg-paper px-3 py-3">
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className={`display text-xl ${alert ? "text-bad" : ""}`}>{value}</dd>
    </div>
  );
}

function Table(props: { title: string; head: string; rows: (UsageStats & { key: string; label: ReactNode })[]; className?: string }) {
  const { title, head, rows, className = "" } = props;
  const th = "px-3 py-2 text-right font-semibold whitespace-nowrap";
  const td = "px-3 py-2 text-right tabular-nums whitespace-nowrap";
  return (
    <section className={`panel min-w-0 ${className}`}>
      <h2 className="display flex h-12 items-center border-b-2 border-ink px-3 text-lg">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-3 py-3 text-sm text-ink-soft">Chưa có lời gọi nào.</p>
      ) : (
        // Cuộn ngang trên điện thoại: cho phép focus bằng bàn phím để cuộn được (WCAG 2.1.1)
        <div className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal" tabIndex={0} role="region" aria-label={title}>
          <table className="w-full text-sm">
            <thead className="border-b-2 border-rule text-xs text-ink-soft">
              <tr>
                <th scope="col" className={`${th} text-left`}>
                  {head}
                </th>
                <th scope="col" className={th}>Lời gọi</th>
                <th scope="col" className={th}>Lỗi</th>
                <th scope="col" className={th}>Token vào</th>
                <th scope="col" className={th}>Token ra</th>
                <th scope="col" className={th}>Trung vị</th>
                <th scope="col" className={th}>p95</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="[&:not(:first-child)]:border-t-2 [&:not(:first-child)]:border-rule">
                  <th scope="row" className="max-w-72 px-3 py-2 text-left font-normal">
                    {r.label}
                  </th>
                  <td className={td}>{nf.format(r.calls)}</td>
                  <td className={`${td} ${highErr(r) ? "font-semibold text-bad" : ""}`}>
                    {r.errors ? `${nf.format(r.errors)} (${pct(r)})` : "0"}
                  </td>
                  <td className={td}>{nf.format(r.tokensIn)}</td>
                  <td className={td}>{nf.format(r.tokensOut)}</td>
                  <td className={td}>{ms(r.p50)}</td>
                  <td className={td}>{ms(r.p95)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
