// Quét khả năng truy cập WCAG 2.1 A/AA bằng axe-core (F6, NFR-UX-02).
// Dùng: A11Y_EMAIL=admin@... A11Y_PASSWORD=... npm run a11y [-- http://localhost:3000]
// Cần trình duyệt: npx playwright-core install chromium-headless-shell (một lần),
// hoặc chỉ tới Chrome/Chromium có sẵn bằng A11Y_CHROME=/đường/dẫn/chrome.
// Tài khoản nên là admin đã có hồ sơ để quét được cả trang quản trị; không có thì chỉ quét trang công khai.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const PUBLIC = ["/dang-nhap", "/dang-ky", "/dieu-khoan", "/quyen-rieng-tu", "/phu-huynh/dong-y?token=khong-hop-le"];
const SIGNED_IN = ["/", "/bat-dau", "/bai-giai", "/hoi-dap", "/trac-nghiem", "/trac-nghiem/tao", "/tien-do", "/tai-khoan"];
const ADMIN = [
  "/quan-tri",
  "/quan-tri/nguoi-dung",
  "/quan-tri/phan-hoi",
  "/quan-tri/phan-hoi/cau-hoi",
  "/quan-tri/phan-hoi/kiem-duyet",
  "/quan-tri/su-dung",
  "/quan-tri/loi",
  "/quan-tri/chuong-trinh",
];

const browser = await chromium.launch({ executablePath: process.env.A11Y_CHROME || undefined });
let failures = 0;

async function scan(paths, signIn) {
  for (const colorScheme of ["light", "dark"]) {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport, colorScheme });
      const page = await ctx.newPage();
      if (signIn) {
        const res = await page.request.post(`${base}/api/auth/sign-in/email`, {
          data: { email: process.env.A11Y_EMAIL, password: process.env.A11Y_PASSWORD },
          headers: { Origin: base },
        });
        if (!res.ok()) throw new Error(`Đăng nhập thất bại: HTTP ${res.status()}`);
      }
      for (const path of paths) {
        await page.goto(base + path, { waitUntil: "networkidle" });
        await page.addScriptTag({ content: axeSource });
        const result = await page.evaluate(() =>
          axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }),
        );
        const tag = `[${colorScheme} ${viewport.width}px] ${path}`;
        if (result.violations.length === 0) {
          console.log(`✓ ${tag}`);
          continue;
        }
        for (const v of result.violations) {
          failures++;
          console.log(`✗ ${tag} → ${page.url().replace(base, "")}: ${v.impact} ${v.id} – ${v.help}`);
          for (const n of v.nodes.slice(0, 5)) console.log(`    ${n.target.join(" ")}`);
        }
      }
      await ctx.close();
    }
  }
}

await scan(PUBLIC, false);
if (process.env.A11Y_EMAIL && process.env.A11Y_PASSWORD) await scan([...SIGNED_IN, ...ADMIN], true);
else console.log("(Bỏ qua trang cần đăng nhập: chưa đặt A11Y_EMAIL / A11Y_PASSWORD)");
await browser.close();

console.log(failures ? `\n${failures} lỗi WCAG A/AA.` : "\nKhông có lỗi WCAG A/AA.");
process.exit(failures ? 1 : 0);
