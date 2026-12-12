import { afterAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { classifyProblem } from "@/lib/solve/service";
import { topicCode } from "@/lib/curriculum/parse";

/**
 * Gắn đề vào bài SGK khi phân loại (C5, FR-ADMIN-05). Chạy: npm run eval -- curriculum
 * Đo trên đề có nhãn: đúng bài / không gắn (null) / gắn nhầm. Gắn nhầm tệ hơn không gắn
 * (mức thành thạo FR-PROG-02 sẽ tính sai), nên ngưỡng nhầm chặt hơn.
 * `accept`: các mã "<lớp>-<bài>" chấp nhận; `orNull`: không gắn cũng tính là đúng.
 */
interface Case {
  grade: number; // lớp của học sinh (hồ sơ)
  problem: string;
  accept: string[];
  orNull?: boolean;
}

const CASES: Case[] = [
  { grade: 1, problem: "Tính: 5 + 3 = ?", accept: ["1-10", "1-12"] },
  { grade: 1, problem: "Điền dấu >, <, = thích hợp: 7 ... 9", accept: ["1-4"] },
  { grade: 2, problem: "Tính: 8 + 5 = ?", accept: ["2-7", "2-8"] },
  { grade: 2, problem: "Một lớp có 32 học sinh, trong đó có 15 học sinh nữ. Hỏi lớp đó có bao nhiêu học sinh nam?", accept: ["2-23", "2-22"] },
  { grade: 3, problem: "Mỗi hộp có 6 cái bánh. Hỏi 7 hộp như thế có bao nhiêu cái bánh?", accept: ["3-9", "3-10"] },
  { grade: 3, problem: "Tính chu vi hình chữ nhật có chiều dài 8 cm, chiều rộng 5 cm.", accept: ["3-50"] },
  { grade: 4, problem: "Tìm hai số, biết tổng của chúng là 120 và hiệu của chúng là 24.", accept: ["4-25"] },
  { grade: 4, problem: "Rút gọn phân số $\\frac{12}{18}$.", accept: ["4-56"] },
  { grade: 5, problem: "Đặt tính rồi tính: 3,25 + 4,8", accept: ["5-19"] },
  { grade: 5, problem: "Một ô tô đi quãng đường 120 km hết 2,5 giờ. Tính vận tốc của ô tô.", accept: ["5-59"] },
  { grade: 5, problem: "Tìm 15% của 240.", accept: ["5-41"] },
  { grade: 6, problem: "Tìm ƯCLN(36, 48).", accept: ["6-11"] },
  { grade: 6, problem: "Tính: $\\frac{2}{3} + \\frac{1}{4}$", accept: ["6-25", "5-6"] },
  { grade: 6, problem: "Tính: (-12) + 7", accept: ["6-14"] },
  { grade: 7, problem: "Ba số a, b, c tỉ lệ với 2; 3; 5 và a + b + c = 50. Tìm a, b, c.", accept: ["7-21"] },
  { grade: 7, problem: "Tìm x, biết: $\\frac{x}{4} = \\frac{6}{8}$", accept: ["7-20"] },
  { grade: 7, problem: "Tính: $\\left(-\\frac{2}{3}\\right)^2$", accept: ["7-3"] },
  { grade: 8, problem: "Tam giác ABC vuông tại A có AB = 6 cm, AC = 8 cm. Tính độ dài cạnh BC.", accept: ["8-35"] },
  { grade: 8, problem: "Giải phương trình: 2(x - 3) = x + 4", accept: ["8-25"] },
  { grade: 8, problem: "Phân tích đa thức thành nhân tử: $x^2 - 9$", accept: ["8-6", "8-9"] },
  { grade: 9, problem: "Giải hệ phương trình: x + y = 7 và x - y = 1", accept: ["9-2"] },
  { grade: 9, problem: "Giải phương trình: $x^2 - 5x + 6 = 0$", accept: ["9-19", "9-20"] },
  { grade: 9, problem: "Rút gọn: $\\sqrt{50} - \\sqrt{18}$", accept: ["9-9", "9-8"] },
  { grade: 10, problem: "Giải bất phương trình: 2x - 5 > 3", accept: ["9-6"], orNull: true },
  { grade: 10, problem: "Tìm toạ độ đỉnh của parabol $y = x^2 - 4x + 3$.", accept: ["10-16"] },
  { grade: 10, problem: "Có bao nhiêu cách xếp 5 bạn ngồi vào một hàng 5 ghế?", accept: ["10-24", "10-23"] },
  { grade: 11, problem: "Cho hàm số $y = x^3 + 2x$. Tính $y'(2)$.", accept: ["11-32", "11-31"] },
  { grade: 11, problem: "Tính: $\\log_2 8 + \\log_3 9$", accept: ["11-19"] },
  { grade: 11, problem: "Cho cấp số cộng có $u_1 = 3$, công sai $d = 4$. Tìm $u_{10}$.", accept: ["11-6"] },
  { grade: 12, problem: "Tính tích phân $\\int_0^1 2x\\,dx$.", accept: ["12-12"] },
  { grade: 12, problem: "Tìm cực trị của hàm số $y = x^3 - 3x$.", accept: ["12-1"] },
  { grade: 12, problem: "Viết phương trình mặt phẳng đi qua A(1; 2; 3) và có vectơ pháp tuyến $\\vec n = (2; -1; 1)$.", accept: ["12-14"] },
  // Lệch lớp: đề lớp dưới (có trong mục lục gửi kèm), đề lớp trên (chỉ so tên, không gắn cũng được)
  { grade: 8, problem: "Tìm x, biết: $\\frac{x}{5} = \\frac{12}{15}$", accept: ["7-20"] },
  { grade: 6, problem: "Cho hàm số $y = x^3 + 2x$. Tính $y'(2)$.", accept: ["11-32", "11-31"], orNull: true },
];

const CONCURRENCY = 5;

afterAll(async () => {
  await db().$disconnect();
});

it("gắn đề vào đúng bài SGK", async () => {
  const user = await db().user.upsert({ where: { email: "eval@local" }, create: { email: "eval@local" }, update: {} });

  const rows: { c: Case; got: string | null; label: string }[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < CASES.length) {
        const c = CASES[i++];
        const r = await classifyProblem(user.id, c.problem, c.grade);
        rows.push({ c, got: r.topic ? topicCode(r.topic) : null, label: r.topic?.title ?? `(${r.classification.topic})` });
      }
    }),
  );

  const verdict = (r: (typeof rows)[number]) =>
    r.got && r.c.accept.includes(r.got) ? "đúng" : r.got === null ? (r.c.orNull ? "đúng" : "không gắn") : "nhầm";
  for (const r of rows) console.log(`[${verdict(r)}] lớp ${r.c.grade} → ${r.got ?? "null"} ${r.label} | ${r.c.problem.slice(0, 60)}`);

  const count = (v: string) => rows.filter((r) => verdict(r) === v).length;
  const ok = count("đúng");
  const wrong = count("nhầm");
  console.log(`Đúng ${ok}/${rows.length}, không gắn ${count("không gắn")}, nhầm ${wrong}`);
  expect(ok / rows.length).toBeGreaterThanOrEqual(0.85);
  expect(wrong / rows.length).toBeLessThanOrEqual(0.1);
});
