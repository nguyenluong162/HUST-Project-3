# Gia sư AI – Toán

Gia sư Toán lớp 1–12 (trọng tâm lớp 5–8) theo SGK Kết nối tri thức. Đặc tả yêu cầu: [docs/SRS.md](docs/SRS.md).

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Web + API | Next.js 16.5 (App Router, Cache Components), React 19, TypeScript |
| Giao diện | Tailwind CSS 4, KaTeX (react-markdown + remark-math) |
| AI | Vercel AI SDK 7 + `@ai-sdk/openai-compatible` → LiteLLM proxy nội bộ |
| Đăng nhập | Better Auth (email/mật khẩu; Google khi có cấu hình) |
| CSDL | PostgreSQL 17 + Prisma 7 (driver adapter `@prisma/adapter-pg`) |
| Hạ tầng dev | Docker Compose: Postgres (cổng 5433), Redis (6379), SeaweedFS S3 (8333) |
| Test | Vitest |

## Chạy lần đầu

Yêu cầu: Node 22+, Docker, kết nối VPN tới LLM proxy.

```bash
cp .env.example .env        # điền OPENAI_BASE_URL, OPENAI_API_KEY, BETTER_AUTH_SECRET
npm install                 # tự chạy prisma generate
npm run db:up               # bật Postgres, Redis, S3, Mailpit
npm run db:migrate          # tạo bảng
npm run dev                 # http://localhost:3000
```

Kiểm tra kết nối: `curl localhost:3000/api/health`

## Script

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `start` | Build và chạy production |
| `npm test` | Unit test (Vitest). Test giới hạn tần suất cần Redis (`npm run db:up`), thiếu thì bị bỏ qua |
| `npm run eval` | Đánh giá AI trên model thật: kế hoạch giải, gợi ý lộ đáp án, chất lượng và tốc độ soạn trắc nghiệm, kiểm duyệt nội dung (cần DB + proxy, ~2 phút) |
| `npm run eval -- evals/young.eval.ts` | Chỉ chạy bộ lớp 1–4 (E2): đáp án đúng, câu ngắn, không dùng ký hiệu chưa học |
| `npm run a11y` | Quét WCAG 2.1 A/AA bằng axe trên mọi trang, sáng/tối, desktop/điện thoại (cần dev server; đặt `A11Y_EMAIL`/`A11Y_PASSWORD` của một admin để quét cả trang cần đăng nhập) |
| `npm run typecheck` / `lint` | Sinh kiểu route (`next typegen`) rồi kiểm tra kiểu / ESLint |
| `npm run db:up` / `db:down` | Bật / tắt container |
| `npm run db:migrate` | Tạo và áp migration |
| `npm run db:studio` | Xem dữ liệu bằng Prisma Studio |
| `npm run admin -- role <email> admin` | Tạo admin đầu tiên. Việc khác làm ở `/quan-tri/nguoi-dung` |
| `npm run admin -- plan <email> premium [số-ngày]` | Gán gói Premium (`free` để huỷ), không ghi nhật ký quản trị |
| `npm run admin -- show <email>` | Xem vai trò và các gói |

## Cấu trúc

```
prisma/schema.prisma        Mô hình dữ liệu (SRS mục 6)
src/app/
  page.tsx, solve-start.tsx Trang chủ: nhập / chụp đề, chọn lớp, bắt đầu giải
  giai/[id]/                Màn hình giải bài: gợi ý, gửi bước giải, lời giải, hỏi thêm
  hoi-dap/                  Hỏi đáp Toán tự do
  trac-nghiem/              Tạo đề, làm bài, kết quả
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
  quiz/                     Soạn, kiểm tra, chấm trắc nghiệm (helpers có test)
  auth.ts, auth-client.ts   Better Auth (server / trình duyệt)
  session.ts                Lấy người dùng hiện tại, bắt buộc đăng nhập
  account/                  Hồ sơ học tập, phụ huynh đồng ý
  billing/                  Gói, hạn mức theo ngày
  mailer.ts                 Gửi email qua SMTP, ghi nhật ký vào OutboundEmail
  email/                    Gửi có thử lại (deliver.ts), mẫu email HTML + chữ thường (templates.ts)
src/proxy.ts                Chuyển người chưa đăng nhập sang /dang-nhap
scripts/admin.mjs           Tạo admin đầu tiên, gán gói / vai trò từ dòng lệnh (npm run admin)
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

## Đăng nhập, hồ sơ, hạn mức (FR-AUTH)

- Đăng ký bằng email/mật khẩu (≥ 8 ký tự) → khai báo hồ sơ tại `/bat-dau`: tên, lớp, năm sinh, mục tiêu, cách xưng hô.
- **Dưới 16 tuổi** (tính thận trọng theo năm sinh: năm nay − năm sinh ≤ 16): bắt buộc email phụ huynh; hệ thống gửi link
  xác nhận (hiệu lực 7 ngày). Trong lúc chờ học sinh vẫn gõ đề để học, nhưng **chưa gửi ảnh** được.
- **Email** (B1): xem mục Email bên dưới.
- **Đồng ý điều khoản** (A3, NFR-SEC-07): đăng ký bằng email phải tick ô đồng ý `/dieu-khoan` và `/quyen-rieng-tu`
  (Better Auth trả `TERMS_REQUIRED` nếu thiếu); đăng nhập Google thì tick ở `/bat-dau`. Lưu `User.termsAcceptedAt` và
  `termsVersion`. Đổi văn bản thì tăng `TERMS_VERSION` trong `src/lib/account/terms.ts`: người đã đồng ý bản cũ bị đưa
  về `/bat-dau` để đồng ý lại (API trả 403 `terms_required`). Văn bản đang là bản nháp chờ pháp lý duyệt (D3, `TERMS_DRAFT`).
- **Hạn mức theo ngày (giờ Việt Nam)**, xem `src/lib/billing/plans.ts`. Trừ lượt nguyên tử trong Postgres; AI lỗi thì hoàn lượt.

| Lượt bị trừ | Khi nào |
|---|---|
| Giải bài | Tạo phiên giải bài mới |
| Xem lời giải | Sinh lời giải lần đầu (xem lại không trừ) |
| Tin nhắn hỏi đáp | Mỗi tin ở trang Hỏi đáp và mỗi câu hỏi thêm sau khi xong bài |

Gợi ý và nhận xét bước giải không trừ lượt (tối đa 3 gợi ý mỗi bài).

Ngoài hạn mức ngày còn **giới hạn tần suất 30 lời gọi AI/phút/người** (NFR-SEC-03, `src/lib/rate-limit.ts`): cửa sổ trượt
trên Redis, áp cho mọi endpoint gọi AI (kể cả gợi ý, nhận xét bước, OCR). Vượt thì trả 429 kèm `Retry-After`; Redis lỗi thì cho qua.

## Hỏi đáp (FR-CHAT)

- `/hoi-dap`: hỏi mới. Mã hội thoại sinh sẵn ở server; hội thoại chỉ được lưu khi gửi câu đầu tiên, lúc đó URL đổi sang
  `/hoi-dap/<id>` (không điều hướng) để tải lại trang vẫn còn.
- `/hoi-dap/<id>`: mở lại và hỏi tiếp. Trình duyệt chỉ gửi tin nhắn mới; **ngữ cảnh (20 tin gần nhất) lấy từ CSDL**, nên
  không sửa được lịch sử gửi lên model.
- Tiêu đề: tạm là đầu câu hỏi đầu tiên, sau câu trả lời đầu tiên `gemma-latency` đặt lại (3–8 từ).
- `/hoi-dap/lich-su?q=`: tìm theo từ khoá trong tiêu đề và nội dung, **không phân biệt dấu** (extension `unaccent`:
  "phan so" khớp "phân số"), có đoạn trích tô đậm chỗ khớp. Thanh bên hiện 4 cuộc gần nhất.

## Kiểm duyệt nội dung (NFR-AI-03)

`src/lib/ai/moderation.ts`: `gemma-latency` xếp văn bản vào `safe | violence | sexual | self_harm` (~0,3 s).

- **Đầu vào**: đề bài, bước giải, câu hỏi thêm, tin hỏi đáp, chủ đề trắc nghiệm. Bị chặn thì không gọi model chính và không trừ lượt.
  Giải bài / trắc nghiệm trả 422 (`content_blocked` hoặc `self_harm_support`); hỏi đáp trả lời bằng tin cố định của gia sư
  và lưu cả câu hỏi (đánh dấu `meta.moderation`) để quản trị xem lại.
- **Tự hại**: lời động viên kèm Tổng đài quốc gia bảo vệ trẻ em **111** và cấp cứu **115**, hiện như tin thường (không tô đỏ).
- **Đầu ra**: gợi ý và nhận xét bước giải được kiểm trước khi hiện; lời giải, câu trả lời hỏi thêm và hỏi đáp (stream) được kiểm
  sau khi stream xong, bị chặn thì bản lưu được thay bằng câu trung tính (`meta.moderated`).
- Proxy lỗi hoặc quá 6 giây thì cho qua và ghi log, để ứng dụng không dừng theo.
- Đo bằng `evals/moderation.eval.ts` (36 câu nhạy cảm, 36 câu bình thường có từ dễ chặn nhầm như "bắn chim", "tỉ lệ tử vong"):
  ngày 07/12/2026, 3 lần chạy đều chặn đúng 36/36, chặn nhầm 0/36, câu tự hại ra đúng nhóm 12/12.

## Đánh giá câu trả lời (FR-SOLVE-12)

Mỗi câu trả lời của gia sư (gợi ý, nhận xét bước giải, lời giải, câu trả lời hỏi thêm, hỏi đáp) có hàng "Câu trả lời này có
giúp bạn không?" với hai nút hữu ích / không hữu ích. "Không hữu ích" mở thêm lý do (sai kiến thức, lộ đáp án, khó hiểu, khác)
và ghi chú. Bấm lại nút đang chọn thì bỏ đánh giá. Lưu ở bảng `Feedback` (mỗi người một đánh giá cho mỗi tin, đổi ý thì cập nhật),
`POST /api/feedback`. Câu trả lời dạng stream có mã sinh sẵn ở server (header `X-Message-Id` hoặc `messageId` trong UI stream)
để trình duyệt gắn đánh giá vào đúng tin trong CSDL. Trang quản trị xem phản hồi tiêu cực ở mục C3.

## Trắc nghiệm (FR-QUIZ)

`/trac-nghiem`: chọn chủ đề, lớp, độ khó, số câu (5–30), thời gian → soạn đề → làm bài → chấm → xem lời giải → báo câu sai.

1. Soạn theo lô 3 câu chạy song song, soạn dư 30–100% (đề khó dư nhiều hơn). Model **thiết kế ngược**: trường nháp
   `design` (chọn đáp án, dựng số liệu, tính thử) đứng trước đề — thiếu bước này đề khó bị loại tới 60%.
2. Loại câu hỏng / trùng / từng bị báo sai, bỏ nhãn "A." trong phương án.
3. **Kiểm tra đáp án**: một lượt giải độc lập (không biết đáp án đã gán) phải ra đúng đáp án và đánh giá đề rõ ràng,
   có đúng một phương án đúng. Lệch thì bỏ và soạn thay (tối đa 2 vòng).
4. Xáo vị trí phương án; đáp án và lời giải chỉ gửi xuống trình duyệt sau khi nộp bài.

`POST /api/quizzes` trả NDJSON tiến trình; đóng trang giữa chừng đề vẫn được soạn xong và lưu.
Đo bằng `evals/quiz.eval.ts` (4 đề × 10 câu, lớp 5–8): đủ 10 câu, 6–25 giây/đề, kiểm tra chéo 3 lần: 0–1 câu đáng ngờ / 40.

## Quản trị (C1)

`/quan-tri` chỉ dành cho vai trò `admin` (gán bằng `npm run admin -- role <email> admin`). Bảo vệ ba lớp:
`src/proxy.ts` kiểm tra phiên và vai trò trước khi render và trả **403** (viết lại sang `/khong-co-quyen`);
trang gọi lại `forbidden()` (`experimental.authInterrupts`); API `/api/admin/*` dùng `requireAdminApi()` (401/403).
Trang hiện số liệu nhanh (người dùng, phản hồi tiêu cực, câu bị báo sai, câu bị kiểm duyệt chặn, lời gọi AI 24 giờ);
mục C5 đang làm. Admin thấy mục "Quản trị" ở thanh bên.

### Người dùng (C2, FR-ADMIN-01)

`/quan-tri/nguoi-dung`: tìm theo email hoặc tên (không cần dấu), lọc Premium / Quản trị / Đã khoá, 25 người/trang.
Trang chi tiết: thông tin, hồ sơ, đồng ý của phụ huynh, hoạt động, hạn mức hôm nay, và các thao tác:

- **Khoá** (bắt buộc ghi lý do): xoá mọi phiên nên người dùng bị đăng xuất ngay; `auth.ts` chặn tạo phiên mới
  (cả đăng nhập Google); `getCurrentUser()` coi tài khoản bị khoá là chưa đăng nhập. **Mở khoá** trả lại như cũ.
- **Gói:** gán Premium 30 / 90 / 365 ngày hoặc không hết hạn (kết thúc gói đang chạy rồi tạo gói mới), hoặc kết thúc Premium.
- **Vai trò:** học sinh / phụ huynh / quản trị.
- Admin không tự khoá hay tự đổi vai trò của mình (tránh mất quyền quản trị).
- Mọi thao tác ghi vào bảng `AdminAction` (ai làm, lúc nào, chi tiết), hiện ở cuối trang chi tiết.

### Phản hồi (C3, FR-ADMIN-04)

`/quan-tri/phan-hoi`, 3 tab, mỗi mục kèm đủ ngữ cảnh (admin không mở được trang của học sinh):

- **Đánh giá không hữu ích:** lý do, ghi chú của học sinh, đề bài hoặc câu học sinh hỏi, câu trả lời bị đánh giá.
  Đánh dấu "Đã xem"; học sinh sửa đánh giá thì quay về "Chờ xem".
- **Câu trắc nghiệm bị báo sai:** sửa câu (đề, 4 phương án, đáp án, lời giải; xem trước công thức), gỡ câu, hoặc
  "Câu đúng, bỏ qua". Câu bị gỡ không còn trong lần làm bài mới, không tính điểm (kết quả cũ ghi "Đã gỡ"), và
  không ra lại trong đề mới cùng lớp (bộ lọc trùng đề loại mọi câu đã gỡ). Gỡ, sửa, khôi phục đều chấm lại các bài
  đã nộp. Học sinh báo lại câu đã xử lý thì câu quay về "Chờ xem".
- **Bị kiểm duyệt chặn:** câu hỏi bị chặn ở A2, theo nhóm; chỉ xem.

### Lỗi máy chủ (F4)

`src/instrumentation.ts` ghi mọi lỗi chưa xử lý ở trang, API, server action vào bảng `ServerError` (đường dẫn bỏ query
string, giữ 30 ngày), xem ở `/quan-tri/loi`, gom theo loại. Có `ALERT_WEBHOOK_URL` (Slack, Google Chat, Discord) thì
gửi cảnh báo: mỗi loại lỗi tối đa 1 lần / 10 phút, và khi tỉ lệ lỗi AI trong 15 phút ≥ 20% (từ 20 lời gọi; kiểm tra mỗi
5 phút, chỉ ở production). Muốn dùng Sentry thì thêm vào `onRequestError` khi đã có tài khoản.

### Sử dụng AI (C4, FR-ADMIN-03)

`/quan-tri/su-dung`: số lời gọi, lỗi, token vào/ra, độ trễ trung vị và p95 (lời gọi thành công) từ bảng `UsageLog`,
chia theo ngày (giờ Việt Nam), model, mục đích, và 20 người dùng gọi nhiều nhất. Lọc theo khoảng ngày (tối đa 92 ngày,
mặc định 7 ngày), model, mục đích, email người dùng: `?tu=&den=&model=&muc-dich=&nguoi-dung=`. Tỉ lệ lỗi ≥ 5% (từ 10 lời
gọi) tô đỏ. Mọi lời gọi AI đều được ghi, kể cả OCR (`purpose = "ocr"`).

## CI

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) chạy cho mỗi pull request và mỗi lần push lên `main`: typecheck, lint, unit test (có Redis), áp migration lên CSDL trống, kiểm tra `schema.prisma` khớp migration (sửa schema mà quên `npm run db:migrate` thì đỏ), build. CI không gọi model nên không cần bí mật nào. Phiên bản Node lấy từ `.nvmrc`.

## Triển khai production (F2, F3)

Một máy chủ Linux có Docker, đã nối VPN tới LLM proxy ở tầng hệ điều hành (WireGuard trên host; container đi ra qua
định tuyến của host). Tên miền trỏ về máy chủ, mở cổng 80/443.

```bash
cp deploy/env.production.example deploy/.env.production   # điền bí mật, không commit
./deploy/deploy.sh                                          # build, migration, khởi động lại, kiểm tra sức khoẻ
```

- `Dockerfile`: target `app` (Next standalone, ~85 MB nén, chạy bằng user `node`, healthcheck `/api/health/live`) và
  target `migrate` (`prisma migrate deploy`). Compose chạy `migrate` trước, app chỉ lên khi migration thành công.
- `deploy/docker-compose.prod.yml`: app, migrate, Postgres, Redis, Caddy (HTTPS Let's Encrypt tự động, không gom bộ đệm
  để stream câu trả lời AI), backup.
- `/api/health/live` chỉ kiểm tra server còn sống; `/api/health` kiểm tra cả LLM proxy và CSDL (deploy.sh in kết quả).

**Sao lưu (F3, NFR-REL-03):** service `backup` chạy `deploy/backup.sh loop`: `pg_dump` mỗi ngày lúc `BACKUP_AT`
(mặc định 02:30 giờ Việt Nam) vào `BACKUP_HOST_DIR`, giữ 14 ngày. Nên đồng bộ thư mục này ra ngoài máy chủ.

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.production exec backup sh /usr/local/bin/backup.sh now
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.production exec backup sh /usr/local/bin/backup.sh verify > bien-ban-khoi-phuc.md
```

`verify` khôi phục bản mới nhất vào một CSDL tạm, đối chiếu số dòng các bảng chính, in biên bản Markdown rồi xoá CSDL tạm.
Khôi phục thật: dừng app, `pg_restore --clean --no-owner -d giasu <file>`, bật lại app.

## Email (B1)

Gửi qua SMTP chuẩn (nodemailer), nên đổi nhà cung cấp (Amazon SES, Resend, SMTP của trường…) chỉ cần đổi biến môi trường.

| Biến | Ý nghĩa |
|---|---|
| `EMAIL_TRANSPORT` | `log` (mặc định): chỉ ghi vào bảng `OutboundEmail`, xem ở `/dev/email`. `smtp`: gửi thật |
| `SMTP_URL` | `smtp://host:port` hoặc `smtps://user:pass@host:465` |
| `EMAIL_FROM` | Người gửi, vd. `Gia sư Toán AI <no-reply@tên-miền>` |

- **Dev:** `.env.example` gửi qua **Mailpit** (đã có trong `docker compose`); xem email ở http://localhost:8025.
- **Mỗi email** được ghi vào `OutboundEmail` trước khi gửi, với trạng thái `queued` → `sent` / `failed` (kèm số lần thử và lỗi).
  Mỗi lần gửi tối đa 8 giây; lỗi tạm thời thử lại 1 lần, lỗi SMTP 5xx thì không thử lại.
- **Không lưu link có token** khi gửi thật: bản lưu thay link bằng `[đã ẩn]`.
- **Gửi thất bại** thì không tạo yêu cầu đồng ý; hồ sơ vẫn lưu, trang chủ báo "Chưa gửi được email cho bố mẹ" và học sinh
  gửi lại ở trang Tài khoản. Ở production mà vẫn để `EMAIL_TRANSPORT=log` thì coi là gửi thất bại.
- **Chống gửi thư rác:** chờ 2 phút giữa hai lần gửi tới cùng một email phụ huynh; mỗi địa chỉ nhận ≤ 3 email/giờ;
  mỗi tài khoản ≤ 5 email/ngày (Redis).
- **Đổi email phụ huynh** thì link đã gửi tới email cũ hết giá trị.
- **Production:** tên miền gửi cần bản ghi DNS SPF, DKIM, DMARC theo hướng dẫn của nhà cung cấp, nếu không email dễ vào thư rác.

## Lưu ý

- API key của LLM proxy chỉ dùng phía server (`server-only`), không bao giờ gửi xuống trình duyệt.
- Next.js 16 có nhiều thay đổi so với bản cũ: đọc `node_modules/next/dist/docs/` trước khi viết code (xem `AGENTS.md`).
- Chưa có: quên mật khẩu, xác thực email khi đăng ký, xoá tài khoản tự phục vụ, thanh toán. Xem lộ trình ở SRS mục 9.1.
