# Gia sư AI – Toán

Gia sư Toán lớp 1–12 (trọng tâm lớp 5–8) theo SGK Kết nối tri thức. Đặc tả yêu cầu: [docs/SRS.md](docs/SRS.md).

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Web + API | Next.js 16.5 (App Router, Cache Components), React 19, TypeScript |
| Giao diện | Tailwind CSS 4, KaTeX (react-markdown + remark-math) |
| AI | Vercel AI SDK 7 + `@ai-sdk/openai-compatible` → LiteLLM proxy nội bộ |
| CSDL | PostgreSQL 17 + Prisma 7 (driver adapter `@prisma/adapter-pg`) |
| Hạ tầng dev | Docker Compose: Postgres (cổng 5433), Redis (6379), SeaweedFS S3 (8333) |
| Test | Vitest |

## Chạy lần đầu

Yêu cầu: Node 22+, Docker, kết nối VPN tới LLM proxy.

```bash
cp .env.example .env        # điền OPENAI_BASE_URL, OPENAI_API_KEY
npm install                 # tự chạy prisma generate
npm run db:up               # bật Postgres, Redis, S3
npm run db:migrate          # tạo bảng
npm run dev                 # http://localhost:3000
```

Kiểm tra kết nối: `curl localhost:3000/api/health`

## Script

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `start` | Build và chạy production |
| `npm test` | Unit test (Vitest) |
| `npm run eval` | Đánh giá AI trên model thật: độ chính xác kế hoạch giải, gợi ý lộ đáp án (cần DB + proxy) |
| `npm run typecheck` / `lint` | Kiểm tra kiểu / ESLint |
| `npm run db:up` / `db:down` | Bật / tắt container |
| `npm run db:migrate` | Tạo và áp migration |
| `npm run db:studio` | Xem dữ liệu bằng Prisma Studio |

## Cấu trúc

```
prisma/schema.prisma        Mô hình dữ liệu (SRS mục 6)
src/app/
  page.tsx, solve-start.tsx Trang chủ: nhập / chụp đề, chọn lớp, bắt đầu giải
  giai/[id]/                Màn hình giải bài: gợi ý, gửi bước giải, lời giải, hỏi thêm
  hoi-dap/                  Hỏi đáp Toán tự do
  api/solve/...             Luồng giải bài (xem bên dưới)
  api/chat/route.ts         Hỏi đáp Toán, streaming (FR-CHAT-01)
  api/ocr/route.ts          Ảnh → Markdown + LaTeX (FR-SOLVE-02)
  api/health/route.ts       Kiểm tra LLM proxy + CSDL
src/lib/
  env.ts                    Biến môi trường (kiểm tra bằng Zod)
  db.ts                     Prisma client
  ai/provider.ts            Chọn model theo vai trò: fast/plan/hint/response/tool
  ai/prompts.ts             System prompt theo lớp, xưng hô, chống prompt injection
  ai/schemas.ts             Schema JSON: phân loại, kế hoạch giải, câu trắc nghiệm
  ai/ocr.ts                 Gọi Chandra OCR, kiểm tra định dạng ảnh
  ai/ocr-markdown.ts        Chuyển HTML của Chandra sang Markdown (có test)
  ai/latex-escapes.ts       Sửa lệnh LaTeX bị JSON "nuốt" (\frac → form feed) (có test)
  solve/service.ts          Nghiệp vụ giải bài từng bước
  solve/leak.ts             Phát hiện / che gợi ý lộ đáp án (có test)
  guest.ts                  Người dùng khách qua cookie (tạm thời, thay bằng FR-AUTH)
evals/                      Bộ đề đánh giá AI (npm run eval)
docker-compose.yml          Hạ tầng dev
```

## Luồng giải bài từng bước (FR-SOLVE)

| Bước | API | Model |
|---|---|---|
| Tạo phiên: phân loại đề → kế hoạch giải ẩn (JSON) | `POST /api/solve` | `gemma-latency` → `-plan` |
| Gợi ý mức 1–3, chặn lộ đáp án (lộ → sinh lại → che số) | `POST /api/solve/:id/hint` | `-hint` |
| Nhận xét bước giải / trả lời câu hỏi, nhận biết đã giải xong | `POST /api/solve/:id/step` | `-hint` |
| Lời giải đầy đủ (stream text, lưu kể cả khi tải lại trang) | `POST /api/solve/:id/solution` | `-response` |
| Hỏi thêm sau khi xong bài (stream text) | `POST /api/solve/:id/ask` | `-response` |

Kế hoạch giải không bao giờ được gửi xuống trình duyệt; đáp án chỉ lộ ra khi học sinh tự giải đúng hoặc chọn xem lời giải.

## Lưu ý

- API key của LLM proxy chỉ dùng phía server (`server-only`), không bao giờ gửi xuống trình duyệt.
- Next.js 16 có nhiều thay đổi so với bản cũ: đọc `node_modules/next/dist/docs/` trước khi viết code (xem `AGENTS.md`).
- Chưa có: đăng nhập thật (đang dùng người dùng khách qua cookie), hạn mức theo gói, danh sách phiên đã giải. Xem lộ trình ở SRS mục 9.1.
