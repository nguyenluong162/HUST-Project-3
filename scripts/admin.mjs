#!/usr/bin/env node
/**
 * Công cụ quản trị dòng lệnh. Việc hằng ngày làm ở trang /quan-tri/nguoi-dung (C2), có ghi nhật ký;
 * script này còn dùng để tạo admin đầu tiên (chưa có ai vào được trang quản trị).
 *
 *   npm run admin -- plan <email> premium [số-ngày]   Gán gói Premium (bỏ trống số ngày = không hết hạn)
 *   npm run admin -- plan <email> free                Huỷ Premium (kết thúc ngay)
 *   npm run admin -- role <email> admin|student|parent
 *   npm run admin -- show <email>
 */
import pg from "pg";

const [cmd, email, arg, days] = process.argv.slice(2);
const usage = () => {
  console.error("Cách dùng: npm run admin -- plan <email> premium|free [số-ngày] | role <email> <vai-trò> | show <email>");
  process.exit(1);
};
if (!cmd || !email) usage();

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query('SELECT id, email, role FROM "User" WHERE lower(email) = lower($1)', [email]);
  const user = rows[0];
  if (!user) throw new Error(`Không có người dùng ${email}`);

  if (cmd === "plan") {
    if (arg === "premium") {
      const n = days ? Number(days) : null;
      if (n !== null && !(n > 0)) throw new Error("Số ngày không hợp lệ");
      await client.query(
        `INSERT INTO "Subscription" (id, "userId", plan, "startsAt", "endsAt", source)
         VALUES (gen_random_uuid()::text, $1, 'premium', now(), $2, 'admin')`,
        [user.id, n === null ? null : new Date(Date.now() + n * 86400_000)],
      );
      console.log(`Đã gán Premium cho ${email}${n ? ` trong ${n} ngày` : " (không hết hạn)"}.`);
    } else if (arg === "free") {
      const r = await client.query(
        `UPDATE "Subscription" SET "endsAt" = now() WHERE "userId" = $1 AND plan = 'premium' AND ("endsAt" IS NULL OR "endsAt" > now())`,
        [user.id],
      );
      console.log(`Đã kết thúc ${r.rowCount} gói Premium của ${email}.`);
    } else usage();
  } else if (cmd === "role") {
    if (!["student", "parent", "admin"].includes(arg)) usage();
    await client.query('UPDATE "User" SET role = $2 WHERE id = $1', [user.id, arg]);
    console.log(`Đã đặt vai trò ${arg} cho ${email}.`);
  } else if (cmd === "show") {
    const subs = await client.query(
      `SELECT plan, "startsAt", "endsAt", source FROM "Subscription" WHERE "userId" = $1 ORDER BY "startsAt" DESC`,
      [user.id],
    );
    console.log({ email: user.email, role: user.role, subscriptions: subs.rows });
  } else usage();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
