# SRS – Gia sư AI hỗ trợ học tập

| | |
|---|---|
| Phiên bản | 0.2 (đã chốt câu hỏi mở) |
| Ngày | 06/12/2026 |
| Trạng thái | Chờ duyệt |

Gia sư AI là một ứng dụng web dạy **Toán lớp 1–12** (trọng tâm lớp 5–8), theo bộ sách giáo khoa **Kết nối tri thức với cuộc sống**. Học sinh chụp hoặc nhập đề bài, rồi được hướng dẫn giải từng bước bằng gợi ý trước khi xem lời giải. Hệ thống cũng sinh trắc nghiệm, flashcard và chấm bài làm. Toàn bộ năng lực AI chạy trên hạ tầng LLM nội bộ sẵn có, gồm Gemma 4 26B và Chandra OCR 2. Sản phẩm kinh doanh theo mô hình freemium.

---

## 1. Giới thiệu

### 1.1 Mục đích

Tài liệu đặc tả yêu cầu phần mềm (SRS) cho bản MVP và các bản kế tiếp. Đây là căn cứ chung để thiết kế, lập trình, kiểm thử và nghiệm thu.

### 1.2 Phạm vi sản phẩm

Môn học: Toán lớp 1–12, ưu tiên chất lượng cho lớp 5–8. Nội dung, thuật ngữ và cách trình bày bám theo SGK Kết nối tri thức.

- **Giải bài theo từng bước**: nhận đề dạng chữ hoặc ảnh, phân tích, gợi ý 3 mức, rồi đến lời giải đầy đủ.
- **Hỏi đáp kiến thức** theo môn và lớp, hiển thị công thức toán học.
- **Trắc nghiệm và flashcard** sinh theo chủ đề hoặc từ tài liệu, có ôn tập ngắt quãng.
- **Chấm bài làm** (dạng ảnh hoặc chữ), chỉ ra bước sai và gợi ý sửa.
- **Theo dõi tiến độ** và điểm yếu của từng học sinh.

Ngoài phạm vi: các môn khác ngoài Toán, học qua giọng nói, sinh hình minh hoạ, lớp học trực tuyến có giáo viên thật (xem mục 9.3).

### 1.3 Đối tượng đọc

Chủ sản phẩm, lập trình viên, kiểm thử viên, người vận hành hạ tầng.

### 1.4 Thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| LLM | Mô hình ngôn ngữ lớn, ở đây là Gemma 4 26B |
| OCR | Nhận dạng chữ và công thức từ ảnh (Chandra OCR 2) |
| LLM proxy | Máy chủ LiteLLM nội bộ, cung cấp API tương thích OpenAI |
| Gợi ý mức 1–3 | Gợi ý tăng dần độ cụ thể: định hướng → bước tiếp theo → gần lời giải |
| Phiên giải bài | Một chuỗi trao đổi quanh một đề bài |
| Kế hoạch giải | Bản phân tích đề do AI tạo, ẩn với học sinh, dùng để sinh gợi ý và kiểm tra bước giải |
| Ôn tập ngắt quãng | Spaced repetition, lên lịch ôn theo thuật toán FSRS |
| SGK KNTT | Bộ sách giáo khoa "Kết nối tri thức với cuộc sống" |
| Gói Free / Premium | Hai gói dịch vụ của mô hình freemium, khác nhau ở hạn mức và tính năng |
| FR / NFR | Yêu cầu chức năng / phi chức năng |

### 1.5 Tham chiếu

- ISO/IEC/IEEE 29148 (kế thừa IEEE 830): cấu trúc tài liệu SRS.
- Kết quả kiểm tra API model ngày 06/12/2026 (mục 2.4).

---

## 2. Mô tả tổng quan

### 2.1 Bối cảnh sản phẩm

Sản phẩm mới, độc lập. Hệ thống gồm ứng dụng web (giao diện và backend), cơ sở dữ liệu, kho lưu ảnh và LLM proxy nội bộ có sẵn. LLM proxy nằm trong mạng riêng, nên backend phải chạy trong cùng mạng hoặc qua VPN.

### 2.2 Nhóm người dùng

| Vai trò | Mô tả | Nhu cầu chính |
|---|---|---|
| Học sinh lớp 5–8 (nhóm trọng tâm) | Tự dùng điện thoại hoặc máy tính | Gỡ bí khi làm bài tập về nhà, ôn kiểm tra, luyện thi vào lớp 6 và lớp 10 |
| Học sinh lớp 1–4 | Thường học cùng phụ huynh, đọc chữ còn chậm | Lời giải ngắn, từ ngữ đơn giản, nhiều ví dụ trực quan |
| Học sinh lớp 9–12 | Tự học | Luyện thi vào lớp 10 và tốt nghiệp THPT |
| Phụ huynh | Đồng ý cho con dùng (bắt buộc với học sinh dưới 16 tuổi), mua gói Premium; theo dõi tiến độ ở v1.0 | Biết con học gì, học bao lâu |
| Quản trị viên | Vận hành hệ thống | Quản lý người dùng, prompt, hạn mức, giám sát chi phí và lỗi |

### 2.3 Môi trường vận hành

- Trình duyệt: Chrome, Safari, Edge, Firefox bản ổn định 2 năm gần nhất. Ưu tiên giao diện mobile-first (học sinh chủ yếu chụp đề bằng điện thoại).
- Máy chủ: Linux, Docker Compose, có kết nối tới LLM proxy.

### 2.4 Phụ thuộc: các model AI có sẵn

Kiểm tra qua `GET /v1/models` và gọi thử ngày 06/12/2026:

| Tên model | Model thật | Năng lực đã kiểm chứng | Độ trễ đo được | Vai trò trong hệ thống |
|---|---|---|---|---|
| `gemma-latency` | Chưa xác nhận. Chạy trên vLLM với `max_model_len` 131.072 giống Gemma 4, nên nhiều khả năng cũng là Gemma 4 với cấu hình ưu tiên tốc độ | Chat ngắn tiếng Việt | ~0,4 s | Phân loại đề, kiểm tra nhanh đáp án ngắn, kiểm duyệt nội dung, đặt tiêu đề phiên |
| `vtllm/gemma-4-26b-plan` | Gemma 4 26B-A4B-it | Suy luận, trả JSON | 1–4 s | Phân tích đề → kế hoạch giải (ẩn) |
| `vtllm/gemma-4-26b-hint` | Gemma 4 26B-A4B-it | Như trên | 1–2 s | Sinh gợi ý mức 1–3, phản hồi bước giải của học sinh |
| `vtllm/gemma-4-26b-response` | Gemma 4 26B-A4B-it | Như trên, streaming | 1–4 s | Lời giải đầy đủ, hỏi đáp kiến thức |
| `vtllm/gemma-4-26b` | Gemma 4 26B-A4B-it | Gọi hàm, chế độ JSON, đọc ảnh | 1–4 s | Sinh trắc nghiệm, flashcard, chấm bài |
| `vtllm/chandra-ocr-2` | Datalab Chandra OCR 2 | Ảnh → HTML có toạ độ, công thức `<math>` | ~0,9 s | Đọc đề, đọc bài làm, số hoá tài liệu |

Ghi chú:

- Giới hạn context (dò qua thông báo lỗi của vLLM ngày 06/12/2026): Gemma 4 và `gemma-latency` **131.072 token**, Chandra OCR 2 **40.000 token**. Proxy đặt mặc định `max_tokens = 40960` cho đầu ra của Gemma.
- API key hiện không bị giới hạn RPM, TPM hay ngân sách. Hạn mức người dùng do ứng dụng tự quản lý (FR-AUTH-05).
- Bốn tên `vtllm/gemma-4-26b*` cùng trỏ về một model. Khác biệt về hành vi do **system prompt của ứng dụng** quyết định. Tên riêng chỉ giúp tách log, hạn mức và theo dõi theo vai trò.
- Không có model embedding, chuyển giọng nói thành chữ, đọc chữ thành giọng nói, hay sinh ảnh.

### 2.5 Ràng buộc

- R1. Chỉ dùng các model ở mục 2.4. Muốn thêm nhà cung cấp khác phải sửa SRS.
- R2. API key của LLM proxy chỉ nằm ở backend, không bao giờ gửi xuống trình duyệt.
- R3. Không có embedding nên truy hồi tài liệu dùng tìm kiếm toàn văn (PostgreSQL full-text, xếp hạng kiểu BM25).
- R4. Nội dung hiển thị và prompt mặc định bằng tiếng Việt. Công thức hiển thị bằng LaTeX.
- R5. Người dùng chủ yếu là trẻ vị thành niên: tuân thủ quy định bảo vệ dữ liệu cá nhân của Việt Nam (Nghị định 13/2023/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân; cần bộ phận pháp lý xác nhận).
- R6. Chỉ hỗ trợ môn Toán. Câu hỏi ngoài Toán được từ chối nhẹ nhàng và hướng học sinh quay lại bài học.
- R7. Nội dung bám theo SGK Kết nối tri thức: tên chương, bài, ký hiệu và cách trình bày lời giải.

### 2.6 Giả định

- A1. LLM proxy đạt độ sẵn sàng ≥ 99% trong giờ cao điểm học tập (17:00–23:00 hằng ngày) và chịu được tải dự kiến (proxy cấu hình 256 request song song cho mỗi model). **Giả định này phải được đơn vị vận hành proxy xác nhận trước khi go-live.**
- A2. Gemma 4 đủ chính xác với Toán phổ thông. Riêng câu trả lời có đáp án cụ thể vẫn cần bước tự kiểm tra (NFR-AI-02).

---

## 3. Kiến trúc và công nghệ

### 3.1 Sơ đồ khối

```mermaid
flowchart LR
    U[Trình duyệt<br/>Học sinh / Admin] -->|HTTPS| W[Next.js<br/>UI + API routes]
    W --> DB[(PostgreSQL<br/>dữ liệu + full-text)]
    W --> S3[(Kho ảnh<br/>SeaweedFS / S3)]
    W --> R[(Redis<br/>rate limit, hàng đợi)]
    W -->|OpenAI-compatible API<br/>qua VPN| P[LiteLLM proxy]
    P --> G[Gemma 4 26B<br/>plan / hint / response / tool]
    P --> L[gemma-latency]
    P --> O[Chandra OCR 2]
```

Mọi lời gọi AI đi qua một lớp **AI Orchestrator** ở backend. Lớp này chọn model theo vai trò, gắn system prompt, kiểm tra JSON đầu ra theo schema, thử lại khi lỗi và ghi log sử dụng.

### 3.2 Công nghệ đề xuất

| Lớp | Công nghệ | Lý do |
|---|---|---|
| Frontend + Backend | Next.js 16.5 (App Router, Cache Components), TypeScript | Một codebase, hỗ trợ streaming, SSR cho mobile |
| UI | Tailwind CSS, shadcn/ui | Nhanh, dễ tuỳ biến, hỗ trợ tốt cho người dùng khuyết tật |
| Hiển thị toán | react-markdown + remark-math + KaTeX | Model trả về Markdown + LaTeX (đã kiểm chứng) |
| Gọi LLM | Vercel AI SDK 7 (`@ai-sdk/openai-compatible`) | Streaming, tool calling, kiểm tra schema bằng Zod |
| Cơ sở dữ liệu | PostgreSQL 17 + Prisma 7 | Quan hệ rõ ràng, full-text search sẵn có |
| Kho ảnh | SeaweedFS (tự host, tương thích S3) hoặc S3 | Ảnh đề và bài làm |
| Cache / hàng đợi | Redis + BullMQ | Giới hạn tần suất, xử lý OCR tài liệu nhiều trang |
| Xác thực | Better Auth 1.7 (email/mật khẩu, Google) | Bản ổn định, hỗ trợ Prisma 7 và Next.js 16; Auth.js v5 vẫn đang beta |
| Triển khai | Docker Compose trên máy chủ có VPN tới proxy | Proxy ở IP nội bộ |
| Giám sát | Log có cấu trúc (pino), bảng `usage_log`, Sentry | Theo dõi lỗi, độ trễ, số token |

---

## 4. Yêu cầu chức năng

Mức ưu tiên: **M** = bắt buộc cho MVP, **S** = nên có (v0.2), **C** = có thể làm sau (v1.0).

### 4.1 Tài khoản và hồ sơ (AUTH)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-AUTH-01 | Đăng ký, đăng nhập bằng email/mật khẩu hoặc Google | M | Đăng nhập thành công thì vào trang chủ; mật khẩu băm bằng argon2/bcrypt |
| FR-AUTH-02 | Hồ sơ học tập: lớp (1–12), mục tiêu (theo kịp lớp, ôn kiểm tra, thi vào 6/10, thi tốt nghiệp) | M | Lớp và mục tiêu được dùng làm ngữ cảnh trong prompt |
| FR-AUTH-03 | Quên mật khẩu qua email | S | Link đặt lại hết hạn sau 30 phút |
| FR-AUTH-04 | Liên kết tài khoản phụ huynh | C | Phụ huynh xem được tiến độ, không xem được nội dung chat |
| FR-AUTH-05 | Gói Free / Premium và hạn mức theo ngày (bảng 4.10); admin gán gói thủ công ở MVP | M | Hết hạn mức thì hiện thông báo và nút nâng cấp; hạn mức đặt lại lúc 00:00 giờ Việt Nam |
| FR-AUTH-06 | Đồng ý của phụ huynh với học sinh dưới 16 tuổi: gửi email xác nhận cho phụ huynh | M | Chưa có xác nhận thì tài khoản chỉ dùng được ở chế độ hạn chế, không lưu ảnh |

### 4.2 Giải bài theo từng bước (SOLVE) – tính năng lõi

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-SOLVE-01 | Nhập đề bằng chữ (có trình gõ công thức đơn giản) hoặc ảnh (chụp, tải lên, dán) | M | Ảnh JPG/PNG/HEIC/WebP ≤ 10 MB; tự nén còn cạnh dài ≤ 2048 px |
| FR-SOLVE-02 | OCR ảnh đề bằng Chandra, chuyển kết quả sang Markdown + LaTeX | M | Hiển thị đề đã đọc trong ≤ 3 s với ảnh 1 trang |
| FR-SOLVE-03 | Học sinh xem lại và sửa đề sau OCR trước khi giải | M | Có nút "Sửa đề"; đề đã sửa là nguồn chính thức cho các bước sau |
| FR-SOLVE-04 | Ảnh có nhiều bài: học sinh chọn bài cần giải | S | Mỗi khối `Section-Header`/bài từ OCR hiện thành một lựa chọn |
| FR-SOLVE-05 | Tự phân loại lớp, chương/bài theo SGK KNTT và dạng bài bằng `gemma-latency`; đề không phải Toán thì báo cho học sinh | M | Phân loại xong ≤ 1 s; học sinh sửa được |
| FR-SOLVE-06 | Tạo kế hoạch giải (ẩn) bằng model `-plan`: các bước, đáp án cuối, lỗi hay gặp | M | Đầu ra JSON đúng schema; sai schema thì thử lại tối đa 2 lần |
| FR-SOLVE-07 | Gợi ý 3 mức bằng model `-hint`, mở lần lượt | M | Gợi ý mức 1–2 không chứa đáp án cuối (kiểm tra tự động bằng cách so với kế hoạch giải) |
| FR-SOLVE-08 | Học sinh nhập bước giải của mình; AI nhận xét đúng/sai và gợi ý bước kế | M | Nhận xét dựa trên kế hoạch giải; không tiết lộ đáp án |
| FR-SOLVE-09 | Xem lời giải đầy đủ bằng model `-response`, hiển thị streaming | M | Ký tự đầu tiên hiện ≤ 2 s; LaTeX hiển thị đúng |
| FR-SOLVE-10 | Hỏi tiếp trong phiên ("vì sao bước 2 lại như vậy?") | M | Giữ ngữ cảnh đề, kế hoạch giải và lịch sử phiên |
| FR-SOLVE-11 | Chế độ "Kiểm tra": học sinh chỉ cần biết đáp án của mình đúng hay sai | S | Trả kết quả đúng/sai và lý do ngắn gọn |
| FR-SOLVE-12 | Đánh giá câu trả lời (hữu ích / không) và báo lỗi | M | Lưu vào CSDL để admin xem lại |
| FR-SOLVE-13 | Sinh 3 bài tương tự sau khi giải xong | S | Cùng dạng, độ khó tương đương hoặc cao hơn một bậc |

### 4.3 Hỏi đáp kiến thức (CHAT)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-CHAT-01 | Hỏi đáp kiến thức Toán theo lớp, hiển thị streaming | M | Ký tự đầu tiên hiện ≤ 2 s; câu hỏi ngoài Toán bị từ chối nhẹ nhàng |
| FR-CHAT-02 | Gửi ảnh trong chat (Gemma đọc ảnh trực tiếp) | S | Hỗ trợ tối đa 4 ảnh mỗi tin nhắn |
| FR-CHAT-03 | Lưu và tìm lại lịch sử hội thoại; tự đặt tiêu đề bằng `gemma-latency` | M | Tìm kiếm theo từ khoá trong tiêu đề và nội dung |
| FR-CHAT-04 | Chuyển một câu trả lời thành flashcard | S | Một chạm tạo thẻ, lưu vào bộ thẻ mặc định |

### 4.4 Trắc nghiệm (QUIZ)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-QUIZ-01 | Tạo đề trắc nghiệm theo lớp, chương/bài SGK KNTT, độ khó, số câu (5–30) | M | Sinh bằng tool calling, mỗi câu có 4 lựa chọn, đáp án, lời giải thích |
| FR-QUIZ-02 | **Kiểm tra đáp án trước khi hiển thị**: một lượt gọi riêng giải lại từng câu, loại hoặc sinh lại câu có đáp án không khớp | M | Không hiển thị câu chưa kiểm tra. *Lý do: khi thử nghiệm, model từng đánh dấu sai đáp án.* |
| FR-QUIZ-03 | Làm bài có tính giờ (tuỳ chọn), nộp bài, xem điểm và giải thích từng câu | M | Chấm tức thì, không cần gọi AI |
| FR-QUIZ-04 | Báo câu hỏi sai; câu bị báo bị ẩn khỏi lần tạo đề sau | M | Admin xem được danh sách câu bị báo |
| FR-QUIZ-05 | Tạo đề từ tài liệu đã tải lên (DOC) | S | Mỗi câu ghi rõ đoạn tài liệu nguồn |
| FR-QUIZ-06 | Dạng câu hỏi khác: điền khuyết, đúng/sai, tự luận ngắn (AI chấm) | C | — |

### 4.5 Flashcard và ôn tập ngắt quãng (FLASH)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-FLASH-01 | Sinh bộ thẻ theo chủ đề (JSON mode) và tạo thẻ thủ công | S | Mặt trước/sau hỗ trợ Markdown + LaTeX |
| FR-FLASH-02 | Lịch ôn theo thuật toán FSRS; 4 mức đánh giá: Quên / Khó / Được / Dễ | S | Trang "Hôm nay cần ôn" hiện đúng số thẻ đến hạn |
| FR-FLASH-03 | Câu sai trong quiz tự thành thẻ ôn tập | C | — |

### 4.6 Chấm bài làm (GRADE)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-GRADE-01 | Tải ảnh bài làm (có thể kèm ảnh đề); OCR cả hai | S | Hỗ trợ tối đa 5 trang |
| FR-GRADE-02 | So bài làm với kế hoạch giải; chỉ ra bước sai đầu tiên và loại lỗi (khái niệm, tính toán, trình bày) | S | Mỗi nhận xét chỉ rõ dòng hoặc bước tương ứng |
| FR-GRADE-03 | Chấm điểm thang 10 theo tiêu chí do hệ thống sinh hoặc người dùng nhập | C | Hiển thị điểm từng tiêu chí |

### 4.7 Tài liệu học (DOC)

Chỉ có ở gói Premium.

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-DOC-01 | Tải PDF/ảnh tài liệu; OCR từng trang trong hàng đợi nền | S | PDF ≤ 50 trang; hiện tiến trình xử lý |
| FR-DOC-02 | Chia tài liệu thành đoạn, đánh chỉ mục toàn văn tiếng Việt | S | Tìm theo từ khoá trả kết quả ≤ 500 ms |
| FR-DOC-03 | Hỏi đáp dựa trên tài liệu: lấy 5–8 đoạn liên quan nhất làm ngữ cảnh, trích dẫn trang | S | Mỗi câu trả lời có trích dẫn tới trang nguồn |

### 4.8 Tiến độ học tập (PROG)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-PROG-01 | Bảng tổng quan: số bài đã giải, số gợi ý đã dùng, điểm quiz, chuỗi ngày học liên tục | S | Cập nhật ngay sau mỗi hoạt động |
| FR-PROG-02 | Mức thành thạo theo chủ đề, tính từ kết quả quiz và số gợi ý cần dùng | C | Chỉ ra 3 chủ đề yếu nhất |
| FR-PROG-03 | Đề xuất bài luyện cho chủ đề yếu | C | — |

### 4.9 Quản trị (ADMIN)

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-ADMIN-01 | Quản lý người dùng: xem, khoá, đặt hạn mức | M | — |
| FR-ADMIN-02 | Quản lý system prompt theo vai trò model, có phiên bản và khôi phục được | S | Sửa prompt không cần triển khai lại |
| FR-ADMIN-03 | Xem log sử dụng: số lời gọi, token, độ trễ, lỗi theo model | M | Lọc theo ngày, người dùng, model |
| FR-ADMIN-04 | Xem phản hồi tiêu cực và câu hỏi bị báo sai | M | — |
| FR-ADMIN-05 | Quản lý danh mục chương/bài Toán 1–12 theo SGK KNTT | M | Danh mục dùng cho phân loại đề, tạo quiz và tính mức thành thạo |

### 4.10 Gói dịch vụ (PLAN)

Con số dưới đây là đề xuất ban đầu, admin chỉnh được trong cấu hình.

| Quyền lợi | Free | Premium |
|---|---|---|
| Phiên giải bài / ngày | 5 | 50 |
| Gợi ý mức 1–3 | Có | Có |
| Xem lời giải đầy đủ / ngày | 3 | Không giới hạn trong hạn mức phiên |
| Tin nhắn hỏi đáp / ngày | 20 | 200 |
| Đề trắc nghiệm / ngày | 2 | 20 |
| Flashcard và ôn tập | Có | Có |
| Chấm bài làm (ảnh) / ngày | 1 | 20 |
| Tài liệu học (DOC) | Không | 20 tài liệu |
| Báo cáo tiến độ cho phụ huynh (v1.0) | Không | Có |

| Mã | Yêu cầu | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| FR-PLAN-01 | Trang so sánh gói và nút nâng cấp | S | — |
| FR-PLAN-02 | Thanh toán trực tuyến (VNPay, MoMo) và tự gia hạn | C | Thanh toán thành công thì gói đổi ngay |

---

## 5. Luồng nghiệp vụ chính

### 5.1 UC-01: Chụp đề và giải theo từng bước

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant W as Web app
    participant OCR as Chandra OCR
    participant F as gemma-latency
    participant PL as gemma -plan
    participant H as gemma -hint
    participant RS as gemma -response

    HS->>W: Chụp ảnh đề
    W->>OCR: Ảnh
    OCR-->>W: HTML + công thức
    W-->>HS: Đề đã đọc (cho phép sửa)
    HS->>W: Xác nhận đề
    par Song song
        W->>F: Phân loại môn / lớp / dạng
    and
        W->>PL: Lập kế hoạch giải (JSON, ẩn)
    end
    loop Tối đa 3 mức hoặc tới khi học sinh tự giải xong
        HS->>W: Xin gợi ý / gửi bước giải
        W->>H: Đề + kế hoạch + bước của HS + mức gợi ý
        H-->>HS: Gợi ý hoặc nhận xét (không lộ đáp án)
    end
    HS->>W: Xem lời giải
    W->>RS: Đề + kế hoạch
    RS-->>HS: Lời giải đầy đủ (streaming)
```

Ngoại lệ:

- OCR không đọc được (ảnh mờ, không có chữ): báo lỗi, gợi ý chụp lại hoặc gõ đề.
- Kế hoạch giải không đúng schema sau 2 lần thử lại: chuyển sang chế độ chat thường với model `-response`, ghi log lỗi.
- Nội dung bị kiểm duyệt chặn: trả thông báo trung tính và không gọi tiếp.

### 5.2 UC-02: Tạo và làm trắc nghiệm

1. Học sinh chọn môn, chủ đề, độ khó, số câu.
2. `vtllm/gemma-4-26b` sinh câu hỏi qua tool `create_quiz` (JSON).
3. Backend kiểm tra schema, loại câu trùng lặp.
4. Lượt kiểm tra: model giải lại từng câu mà không biết đáp án đã gán. Câu nào lệch thì sinh lại (tối đa 2 lần), sau đó vẫn lệch thì bỏ.
5. Hiển thị đề. Học sinh làm và nộp bài.
6. Chấm tại backend, hiển thị điểm và giải thích. Cập nhật mức thành thạo theo chủ đề.

### 5.3 UC-03: Chấm bài làm

1. Học sinh tải ảnh đề và ảnh bài làm.
2. OCR cả hai. Học sinh xác nhận nội dung đã đọc.
3. Model `-plan` lập kế hoạch giải chuẩn.
4. `vtllm/gemma-4-26b` so sánh bài làm với kế hoạch, trả JSON gồm các bước, đúng/sai, loại lỗi, nhận xét.
5. Hiển thị bài làm, đánh dấu bước sai, kèm gợi ý sửa.

---

## 6. Yêu cầu dữ liệu

### 6.1 Thực thể chính

| Thực thể | Trường chính | Ghi chú |
|---|---|---|
| `User` | id, email, password_hash, role (student/parent/admin), created_at | |
| `Profile` | user_id, grade, goal, textbook (mặc định KNTT), parent_email, parent_consent_at | 1–1 với User |
| `Subscription` | user_id, plan (free/premium), starts_at, ends_at, source (admin/payment) | |
| `CurriculumTopic` | id, grade, chapter, lesson, title, textbook | Danh mục chương/bài SGK KNTT |
| `DailyQuota` | user_id, date, solves, solutions, messages, quizzes, grades | Đếm hạn mức theo ngày |
| `SolveSession` | id, user_id, problem_text, source_image_id, grade, topic_id, problem_type, plan_json, hints_used, status, created_at | Một phiên giải bài |
| `Message` | id, session_id, role, content, model, tokens_in, tokens_out, latency_ms | Dùng chung cho phiên giải bài và chat |
| `Conversation` | id, user_id, title, grade | Hỏi đáp tự do |
| `Attachment` | id, user_id, storage_key, mime, size, ocr_html, ocr_markdown | Ảnh đề, bài làm, trang tài liệu |
| `Quiz` | id, user_id, grade, topic_id, difficulty, source_document_id | |
| `Question` | id, quiz_id, stem, options[], answer_index, explanation, verified, reported | |
| `QuizAttempt` | id, quiz_id, user_id, answers[], score, duration_s | |
| `Deck` / `Flashcard` | deck: id, user_id, name; card: id, deck_id, front, back, fsrs_state | |
| `Review` | id, card_id, rating, reviewed_at, next_due | |
| `Document` / `DocumentChunk` | doc: id, user_id, title, pages, status; chunk: id, doc_id, page, content, tsv | `tsv` = cột tsvector dùng cho tìm kiếm |
| `TopicMastery` | user_id, topic_id, score, updated_at | |
| `Feedback` | id, user_id, target_type, target_id, rating, comment | |
| `PromptVersion` | id, role, content, version, active | |
| `UsageLog` | id, user_id, model, purpose, tokens, latency_ms, status, created_at | |

### 6.2 Lưu trữ và xoá dữ liệu

- Ảnh gốc giữ 180 ngày rồi xoá; văn bản OCR giữ theo phiên.
- Người dùng tự xoá được phiên, tài liệu và toàn bộ tài khoản. Xoá tài khoản thì xoá toàn bộ dữ liệu trong ≤ 30 ngày.

---

## 7. Yêu cầu phi chức năng

### 7.1 Hiệu năng

| Mã | Yêu cầu |
|---|---|
| NFR-PERF-01 | Chat và lời giải: ký tự đầu tiên hiện ≤ 2 s (p95) |
| NFR-PERF-02 | OCR một ảnh ≤ 3 s (p95); phân loại ≤ 1 s |
| NFR-PERF-03 | Gợi ý một mức ≤ 4 s (p95), tính cả lần đầu phải chờ lập kế hoạch giải |
| NFR-PERF-04 | Sinh 10 câu trắc nghiệm, kể cả lượt kiểm tra, ≤ 20 s, có hiện tiến trình |
| NFR-PERF-05 | Trang đầu tải xong ≤ 2,5 s (LCP) trên mạng 4G |
| NFR-PERF-06 | MVP chịu 200 người dùng đồng thời |

### 7.2 Bảo mật và quyền riêng tư

| Mã | Yêu cầu |
|---|---|
| NFR-SEC-01 | API key LLM chỉ lưu ở biến môi trường của backend; không ghi vào log |
| NFR-SEC-02 | HTTPS bắt buộc; cookie phiên đăng nhập có HttpOnly, Secure, SameSite=Lax |
| NFR-SEC-03 | Giới hạn tần suất chống lạm dụng: 30 lời gọi AI/phút mỗi người dùng, áp dụng thêm ngoài hạn mức gói (4.10) |
| NFR-SEC-04 | Kiểm tra loại file theo nội dung (magic bytes), không theo đuôi file; giới hạn kích thước |
| NFR-SEC-05 | Phân quyền theo vai trò; người dùng chỉ truy cập được dữ liệu của mình |
| NFR-SEC-06 | Chống prompt injection: nội dung đề và tài liệu được đặt trong khối phân cách, system prompt dặn rõ không làm theo chỉ dẫn nằm trong đề |
| NFR-SEC-07 | Có màn hình đồng ý xử lý dữ liệu. Phần lớn người dùng (lớp 1–9) dưới 16 tuổi nên luồng đồng ý của phụ huynh (FR-AUTH-06) là bắt buộc. Pháp lý cần xác nhận độ tuổi và hình thức đồng ý |

### 7.3 Chất lượng và an toàn AI

| Mã | Yêu cầu |
|---|---|
| NFR-AI-01 | Gợi ý mức 1–2 không được chứa đáp án cuối. Có bộ kiểm thử tự động ≥ 50 đề mẫu |
| NFR-AI-02 | Mọi đáp án có cấu trúc (quiz, chấm điểm) phải qua bước tự kiểm tra trước khi hiển thị |
| NFR-AI-03 | Kiểm duyệt đầu vào và đầu ra bằng `gemma-latency`: chặn nội dung bạo lực, tình dục, tự hại; câu hỏi về tự hại thì kèm thông tin hỗ trợ |
| NFR-AI-04 | Giọng điệu thân thiện, khuyến khích, phù hợp lứa tuổi; xưng hô thống nhất ("mình – bạn" hoặc "thầy/cô – em", chọn được trong cài đặt). Lớp 1–4: câu ≤ 15 từ, không dùng ký hiệu chưa học. Phương pháp giải không vượt quá kiến thức của lớp đó (ví dụ lớp 5 không dùng phương trình có ẩn x) |
| NFR-AI-05 | Có bộ đề đánh giá (eval) Toán 1–12 lấy từ SGK và sách bài tập KNTT, ≥ 300 đề, trong đó ≥ 60% thuộc lớp 5–8; chạy lại mỗi khi đổi prompt. Độ chính xác lời giải: ≥ 95% với lớp 1–8, ≥ 90% với lớp 9–12 |
| NFR-AI-06 | Hiển thị cảnh báo: "AI có thể sai, hãy kiểm tra lại" ở lời giải và kết quả chấm |

### 7.4 Độ sẵn sàng và độ tin cậy

| Mã | Yêu cầu |
|---|---|
| NFR-REL-01 | Uptime ứng dụng ≥ 99,5%/tháng (không tính sự cố của LLM proxy) |
| NFR-REL-02 | LLM proxy lỗi hoặc quá thời gian chờ: thử lại có giãn cách (tối đa 2 lần), sau đó báo lỗi rõ ràng; dữ liệu nhập của người dùng không bị mất |
| NFR-REL-03 | Sao lưu CSDL hằng ngày, giữ 14 ngày; thử khôi phục hằng tháng |

### 7.5 Khả năng sử dụng

| Mã | Yêu cầu |
|---|---|
| NFR-UX-01 | Mobile-first; dùng tốt trên màn hình rộng 360 px |
| NFR-UX-02 | Đạt WCAG 2.1 AA: tương phản, điều hướng bằng bàn phím, nhãn cho trình đọc màn hình |
| NFR-UX-03 | Có chế độ tối |
| NFR-UX-04 | Từ trang chủ đến lúc chụp đề tối đa 2 thao tác |

### 7.6 Khả năng bảo trì và mở rộng

| Mã | Yêu cầu |
|---|---|
| NFR-MNT-01 | Tên model và base URL cấu hình bằng biến môi trường; đổi model không cần sửa code |
| NFR-MNT-02 | Prompt lưu trong CSDL hoặc file có phiên bản, không viết cứng trong code xử lý |
| NFR-MNT-03 | Độ phủ test ≥ 70% cho phần orchestrator và chấm điểm |

---

## 8. Giao diện ngoài

### 8.1 Màn hình chính

| Màn hình | Nội dung |
|---|---|
| Trang chủ | Nút chụp đề nổi bật, ô nhập đề, phiên gần đây, số thẻ cần ôn hôm nay |
| Phiên giải bài | Đề (sửa được) → nút "Gợi ý 1/2/3", ô nhập bước giải, nút "Xem lời giải", khung chat hỏi tiếp |
| Chat | Danh sách hội thoại, khung chat có streaming, đính kèm ảnh |
| Trắc nghiệm | Form tạo đề → làm bài → kết quả và giải thích |
| Flashcard | Danh sách bộ thẻ, màn hình ôn thẻ (lật thẻ, 4 nút đánh giá) |
| Tài liệu | Danh sách tài liệu, trạng thái xử lý, hỏi đáp theo tài liệu |
| Tiến độ | Biểu đồ hoạt động, mức thành thạo theo chủ đề |
| Quản trị | Người dùng, prompt, log, phản hồi |

### 8.2 API nội bộ (backend)

| Phương thức | Endpoint | Mục đích |
|---|---|---|
| POST | `/api/uploads` | Tải ảnh, trả `attachment_id` |
| POST | `/api/ocr` | OCR một attachment |
| POST | `/api/solve` | Tạo phiên giải bài từ đề đã xác nhận |
| POST | `/api/solve/:id/hint` | Lấy gợi ý mức kế tiếp |
| POST | `/api/solve/:id/step` | Gửi bước giải để nhận xét |
| POST | `/api/solve/:id/solution` | Lời giải đầy đủ (stream) |
| POST | `/api/chat` | Chat (stream) |
| POST | `/api/quizzes` | Tạo đề trắc nghiệm |
| POST | `/api/quizzes/:id/attempts` | Nộp bài |
| GET/POST | `/api/decks`, `/api/cards/:id/review` | Flashcard, ôn tập |
| POST | `/api/documents` | Tải tài liệu, xếp hàng OCR |
| POST | `/api/grade` | Chấm bài làm |

Phản hồi dạng stream dùng Server-Sent Events. Lỗi trả theo định dạng `{ error: { code, message } }`.

### 8.3 Giao tiếp với LLM proxy

- Giao thức: OpenAI Chat Completions, `POST {OPENAI_BASE_URL}/chat/completions`, xác thực bằng `Authorization: Bearer {OPENAI_API_KEY}`.
- Ảnh gửi dạng `image_url` base64 data URL.
- OCR: gửi ảnh tới `vtllm/chandra-ocr-2`, nhận HTML có `data-bbox` và `data-label`. Backend chuyển sang Markdown, đổi `<math>` thành LaTeX.
- Đầu ra có cấu trúc: dùng `tools` hoặc `response_format: json_object`, rồi kiểm tra lại bằng Zod.
- Timeout: 10 s với OCR và phân loại; 60 s với sinh nội dung dài.
- Biến môi trường:

```
OPENAI_BASE_URL=...
OPENAI_API_KEY=...
MODEL_FAST=gemma-latency
MODEL_PLAN=vtllm/gemma-4-26b-plan
MODEL_HINT=vtllm/gemma-4-26b-hint
MODEL_RESPONSE=vtllm/gemma-4-26b-response
MODEL_TOOL=vtllm/gemma-4-26b
MODEL_OCR=vtllm/chandra-ocr-2
```

---

## 9. Phạm vi phát hành và rủi ro

### 9.1 Lộ trình

| Bản | Nội dung | Mục tiêu |
|---|---|---|
| **MVP (v0.1)** | AUTH-01/02/05/06, toàn bộ SOLVE mức M, CHAT-01/03, QUIZ mức M, ADMIN-01/03/04/05; Toán 1–12, kiểm thử kỹ lớp 5–8 | Học sinh chụp đề Toán, được gợi ý, xem lời giải; làm được trắc nghiệm; gói Free/Premium do admin gán |
| v0.2 | Flashcard + FSRS, Chấm bài, Tài liệu + hỏi đáp theo tài liệu, PROG-01, các mục S còn lại | Vòng học khép kín: học → luyện → ôn |
| v1.0 | Thanh toán trực tuyến (FR-PLAN-02), tài khoản phụ huynh, mức thành thạo và đề xuất bài luyện, câu hỏi tự luận | Doanh thu và cá nhân hoá |
| Sau v1.0 | Mở rộng môn khác, hỗ trợ bộ sách Chân trời sáng tạo và Cánh diều | Mở rộng thị trường |

### 9.2 Rủi ro

| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| AI giải sai hoặc gán sai đáp án | Học sinh học sai, mất lòng tin | Bước tự kiểm tra (NFR-AI-02), bộ eval, nút báo lỗi, cảnh báo "AI có thể sai" |
| Gợi ý lộ đáp án, học sinh chỉ chép bài | Mất giá trị sư phạm | Kế hoạch giải tách riêng, kiểm tra tự động gợi ý so với đáp án, prompt nghiêm |
| LLM proxy nội bộ gián đoạn hoặc quá tải (SLA chưa xác nhận) | Toàn bộ tính năng AI ngừng, nhất là giờ cao điểm 17:00–23:00 | Xác nhận SLA trước go-live (A1); thử lại, hàng đợi, trang trạng thái; kiểm thử tải 200 người dùng đồng thời trên proxy thật |
| Học sinh nhỏ tuổi dùng sai cách hoặc gặp lời giải vượt chương trình | Khó hiểu, phụ huynh phàn nàn | Prompt theo lớp (NFR-AI-04), eval riêng cho lớp 1–4 |
| Hạn mức Free quá chặt hoặc quá lỏng | Tỷ lệ chuyển đổi thấp hoặc chi phí cao | Theo dõi `DailyQuota` và tỷ lệ nâng cấp, chỉnh hạn mức theo dữ liệu |
| OCR sai với chữ viết tay | Giải sai đề | Bắt buộc bước xác nhận/sửa đề (FR-SOLVE-03) |
| Prompt injection qua ảnh hoặc tài liệu | Model làm sai chỉ dẫn | Phân cách nội dung, kiểm duyệt đầu ra |
| Dữ liệu trẻ vị thành niên | Rủi ro pháp lý | Đồng ý của phụ huynh, tối thiểu hoá dữ liệu, chính sách xoá |
| Không có embedding | Truy hồi tài liệu kém với câu hỏi diễn đạt khác từ khoá | Full-text kèm mở rộng truy vấn bằng `gemma-latency`; bổ sung embedding khi có |

### 9.3 Ngoài phạm vi

- Học bằng giọng nói (chuyển giọng nói thành chữ, đọc chữ thành giọng nói).
- Sinh hình minh hoạ hoặc vẽ đồ thị bằng AI (đồ thị hàm số có thể vẽ bằng thư viện ở phía client trong bản sau).
- Các môn khác ngoài Toán; bộ sách khác ngoài Kết nối tri thức.
- Lớp học có giáo viên thật, ứng dụng mobile native.

### 9.4 Quyết định đã chốt (06/12/2026)

| Câu hỏi | Quyết định | Ảnh hưởng tới SRS |
|---|---|---|
| `gemma-latency` dùng model gì, context bao nhiêu? | vLLM, context 131.072 token, nhiều khả năng là Gemma 4. Chưa có xác nhận chính thức, nhưng không chặn việc phát triển | 2.4 |
| Giới hạn context của Gemma 4 trên proxy? | 131.072 token đầu vào + đầu ra; Chandra OCR 40.000 token | 2.4; đủ cho tài liệu dài, không cần cắt lịch sử chat ở MVP |
| Hạn mức và SLA của LLM proxy? | Chưa rõ. Ghi giả định ≥ 99% trong giờ cao điểm, phải xác nhận trước go-live. Key hiện không giới hạn RPM/TPM | 2.6 (A1), 9.2 |
| Mô hình kinh doanh? | Freemium | FR-AUTH-05, 4.10, `Subscription`, `DailyQuota`, lộ trình |
| Bộ SGK nào? | Kết nối tri thức | R7, FR-SOLVE-05, FR-QUIZ-01, FR-ADMIN-05, `CurriculumTopic`, NFR-AI-05 |
| Môn và lớp cho MVP? | Toán lớp 1–12, trọng tâm lớp 5–8 | 1.2, 2.2, R6, NFR-AI-04/05, FR-AUTH-06 |

### 9.5 Việc còn phải làm trước go-live

- Đơn vị vận hành LLM proxy xác nhận SLA và tải chịu được (A1).
- Pháp lý xác nhận độ tuổi cần phụ huynh đồng ý và nội dung chính sách quyền riêng tư (NFR-SEC-07).
- Chốt giá gói Premium và hạn mức cuối cùng (4.10).
