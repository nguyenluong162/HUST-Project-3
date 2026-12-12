#!/usr/bin/env node
/**
 * Sinh câu lệnh SQL nạp danh mục SGK (C5) từ prisma/curriculum/kntt-toan.txt.
 *   node scripts/curriculum-sql.mjs >> prisma/migrations/<tên>/migration.sql
 * Dùng id cố định và ON CONFLICT DO NOTHING: không ghi đè chỗ admin đã sửa trên trang /quan-tri/chuong-trinh.
 */
import { readFileSync } from "node:fs";
import { parseCurriculum, TEXTBOOK } from "../src/lib/curriculum/parse.ts";

const file = new URL("../prisma/curriculum/kntt-toan.txt", import.meta.url);
const topics = parseCurriculum(readFileSync(file, "utf8"));
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;

const byGrade = Map.groupBy(topics, (t) => t.grade);
const out = [`-- Danh mục SGK Toán 1–12 Kết nối tri thức: ${topics.length} bài (sinh bởi scripts/curriculum-sql.mjs)`];
for (const [grade, rows] of byGrade) {
  out.push(
    `-- Lớp ${grade}: ${rows.length} bài`,
    'INSERT INTO "CurriculumTopic" ("id", "textbook", "grade", "chapter", "lessonNo", "title") VALUES',
    rows.map((t) => `  (${q(t.id)}, ${q(TEXTBOOK)}, ${t.grade}, ${q(t.chapter)}, ${t.lessonNo}, ${q(t.title)})`).join(",\n"),
    'ON CONFLICT DO NOTHING;',
  );
}
console.log(out.join("\n"));
