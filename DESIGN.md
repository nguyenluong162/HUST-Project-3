---
name: Gia sư AI – Toán
description: Gia sư Toán dựng trên giấy kẻ ô; mực xanh than, một màu cam cho hành động chính.
colors:
  paper: "#ffffff"
  grid: "#e3ebf7"
  ink: "#0b1f3a"
  ink-soft: "#3d4f6b"
  rule: "#b9cbe6"
  wash: "#f1f5fc"
  signal: "#ff5a1f"
  signal-hover: "#ff7440"
  signal-wash: "#fff0e8"
  on-signal: "#0b1f3a"
  ok: "#0f7b4b"
  ok-wash: "#e6f5ec"
  warn: "#9a5b00"
  warn-wash: "#fff4dc"
  bad: "#c42b1c"
  bad-wash: "#fdecea"
typography:
  display-hero:
    fontFamily: "Chakra Petch, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  display-page:
    fontFamily: "Chakra Petch, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Chakra Petch, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Chakra Petch, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  body-problem:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.625
    fontFeature: "tnum"
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
    fontFeature: "tnum"
  lede:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  button:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.2
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.4
  tag:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.4
rounded:
  none: "0px"
spacing:
  cell: "24px"
  row: "48px"
  inset: "12px"
  stack: "16px"
  section: "48px"
  column: "672px"
  column-narrow: "432px"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "48px"
  button-hover:
    backgroundColor: "{colors.wash}"
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.signal-hover}"
  button-primary-disabled:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.ink-soft}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "48px"
  button-sm:
    typography: "{typography.label}"
    padding: "0 12px"
    height: "36px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
  tag:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.tag}"
    rounded: "{rounded.none}"
    padding: "2px 8px"
  tag-solved:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
  panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  panel-header:
    typography: "{typography.title}"
    padding: "0 12px"
    height: "48px"
  nav-tab:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    height: "48px"
  nav-tab-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  ladder-cell-open:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.ui}"
    height: "48px"
  ladder-cell-next:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.ink}"
    height: "48px"
  ladder-cell-waiting:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
    height: "48px"
  alert:
    backgroundColor: "{colors.bad-wash}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    padding: "8px 12px"
---

# Design System: Gia sư AI – Toán

## Overview

**Creative North Star: "Tờ giấy kẻ ô"**

Toán được làm trên giấy kẻ ô, nên app dựng thẳng trên lưới ô đó. Nền trắng phủ một lưới 24px xanh rất nhạt, hiện rõ trên mọi màn; mọi khối là hình chữ nhật viền mực 2px, góc vuông, nền giấy che lưới bên dưới. Hàng điều khiển cao đúng hai ô (48px). Không bóng, không bo, không gradient trang trí: chiều sâu chỉ đến từ việc khối giấy đặc che lưới.

Bảng màu gần như đơn sắc: mực xanh than trên giấy trắng, cộng đúng một màu cam được dành cho hành động chính, ô gợi ý đang chờ mở và dấu "tự giải xong". Ba màu trạng thái (xanh lá, nâu hổ phách, đỏ) chỉ xuất hiện khi gia sư đánh giá một bước giải, trong lỗi, hoặc ở kết quả trắc nghiệm. Tiêu đề dùng Chakra Petch đậm, vuông vức như chữ kỹ thuật; thân chữ Be Vietnam Pro, chữ số đều cột trên toàn app.

Mật độ vừa phải cho điện thoại 360px: một cột duy nhất, hàng 48px, đệm trong 12px. Có chế độ tối đầy đủ, giữ nguyên cấu trúc, chỉ đảo giấy và mực.

**Key Characteristics:**
- Lưới ô 24px luôn hiện; mép trái/phải của cột nội dung rơi đúng trên nét lưới.
- Mọi khối: viền mực 2px, góc 0, nền giấy, không bóng.
- Một màu cam duy nhất cho "đi tiếp"; chữ trên cam luôn là mực xanh than cố định.
- Nét chéo cam là ký hiệu "đi tiếp / xong" (trong nút chính, trên thang gợi ý khi tự giải).
- Chuyển động duy nhất có chủ đích: ô thang gợi ý lấp đầy theo đường chéo.

## Colors

Giấy, mực và một tín hiệu cam; trạng thái chỉ dùng khi có điều cần báo.

### Primary
- **Cam tín hiệu** (signal): nền nút chính, gạch chân tab đang mở, ô gợi ý kế tiếp (viền trong), ô "Gợi ý N" trong khối tin nhắn, chữ nhấn trong tiêu đề ("Toán", "nào?"), màu gạch chân liên kết, marker danh sách, caret, vòng focus, vùng chọn chữ. Khi rê chuột nút chính sáng lên thành signal-hover. Tối: #ff7a45.
- **Cam nhạt** (signal-wash): nền ô gợi ý đang chờ mở, nền nút chính khi bị khóa, khung xác nhận "Xem luôn lời giải?". Tối: #2b1a14.
- **Mực trên cam** (on-signal): chữ đặt trên nền cam. Giữ #0b1f3a ở cả hai chế độ vì mực ở chế độ tối là màu sáng và sẽ mất tương phản trên cam.

### Neutral
- **Giấy** (paper): nền trang và nền mọi khối. Tối: #0a1424.
- **Lưới** (grid): nét lưới ô 1px trên nền body. Tối: #142238.
- **Mực xanh than** (ink): chữ chính, mọi viền 2px của khối, nền nút mực, tab đang mở, ô gợi ý đã mở, đầu khối "Lời giải". Tối: #e7eefb.
- **Mực phụ** (ink-soft): chữ phụ, placeholder, nhãn ô chưa tới lượt; 8.3:1 trên giấy. Tối: #a9b8d1.
- **Nét phụ** (rule): đường phân cách giữa các hàng trong một khối, viền gạch đứt của trạng thái rỗng, viền tag phụ, viền nút bị khóa, thanh cuộn. Tối: #2c4163.
- **Mảng nhạt** (wash): rê chuột trên hàng/nút, bong bóng tin nhắn của học sinh, chân khối và vùng xem trước. Tối: #101d33.

### Trạng thái
- **Đúng** (ok / ok-wash): ô phán định "Đúng rồi", khung "Bạn đã tự giải được bài này!", câu đúng trong kết quả trắc nghiệm. Tối: #4cc98a / #0f2a1f.
- **Gần đúng / chờ** (warn / warn-wash): ô phán định "Gần đúng", khung chờ bố mẹ đồng ý, chữ "chưa xác nhận". Tối: #f0b545 / #2b2210.
- **Sai / lỗi** (bad / bad-wash): ô "Chưa đúng", thông báo lỗi, tag hết lượt, đồng hồ trắc nghiệm còn dưới 60 giây. Tối: #ff7b6e / #2e1514.

### Named Rules
**The One Signal Rule.** Cam chỉ dành cho "bước tiếp theo" và "đã xong": nút chính, ô gợi ý kế tiếp, tab đang mở, dấu tự giải. Mỗi màn chỉ có một nút cam đặc.

**The Fixed Ink Rule.** Chữ trên nền cam luôn là on-signal (#0b1f3a), không dùng biến ink, kể cả ở chế độ tối.

**The Cam-Là-Chữ-Lớn Rule.** Cam trên giấy trắng chỉ đạt khoảng 3.1:1, nên cam làm màu chữ chỉ dùng ở cỡ tiêu đề (từ 22px đậm trở lên); chữ thường đặt trên cam, không đặt cam lên chữ thường.

## Typography

**Display Font:** Chakra Petch 600/700 (dự phòng Be Vietnam Pro, system-ui)
**Body Font:** Be Vietnam Pro 400/500/600/700 (dự phòng system-ui)

Cả hai nạp qua next/font với subset vietnamese và latin.

**Character:** Chakra Petch vuông góc, hơi kỹ thuật, hợp với lưới và góc vuông; Be Vietnam Pro rõ dấu tiếng Việt, mềm hơn cho đoạn văn dài. Toàn body bật chữ số đều cột (tabular-nums) để điểm, lượt, phân số thẳng hàng.

### Hierarchy
- **Display hero** (700, 3rem trên điện thoại, 4.5rem từ 640px, line-height 1, -0.01em): chỉ cho lời chào ở trang chủ ("Xin chào <tên>!", tên tô cam).
- **Display page** (700, 2.25rem lên 3rem): tiêu đề trang Trắc nghiệm, Tài khoản; tên đề trắc nghiệm dùng biến thể 2rem lên 2.75rem; điểm số trong khối kết quả dùng 3.5rem.
- **Headline** (700, 1.5rem): tiêu đề mục như "Đề của bạn".
- **Title** (700, 1.125rem): tiêu đề nằm trong thanh đầu khối cao 48px ("Đề bài", "Lời giải", "Gói").
- **Body problem** (400, 1.0625rem, leading-relaxed): đề bài trong ô nhập và khối đề.
- **Body tutor** (400, 1rem, line-height 1.7, tối đa 68ch): nội dung Markdown gia sư trả về.
- **Lede** (400, 0.9375rem, ink-soft): một câu giới thiệu dưới tiêu đề trang.
- **UI** (600, 0.875rem): tab, ô thang gợi ý, chữ trong hàng danh sách.
- **Label** (600, 0.8125rem): nhãn trường nhập; nhãn khối tin nhắn dùng 0.75rem 700.
- **Tag** (700, 0.75rem): thẻ trạng thái, ô lượt còn lại.

### Named Rules
**The Display Is Chakra Rule.** Mọi tiêu đề, logo chữ, số thứ tự câu và số gợi ý dùng lớp display (Chakra Petch 700, line-height 1, text-wrap balance). Không dùng Chakra cho đoạn văn.

**The Sentence Case Rule.** Không chữ in hoa toàn bộ, không giãn chữ; nhãn viết thường như câu.

## Layout

Một cột căn giữa: 672px (trang thường) hoặc 432px (đăng nhập, đăng ký, hồ sơ), và trên màn hẹp bằng chiều rộng màn trừ 32px rồi làm tròn xuống bội số 24px. Lưới nền body được neo vào mép trái cột (cùng phép tính), nên cả hai mép cột rơi đúng trên nét lưới ở mọi chiều rộng.

Điều hướng theo cỡ màn (AppShell): từ 1024px có thanh bên 264px bên trái (logo, "Bài mới", mục chính, hai nhóm đóng/mở "Bài giải gần đây" (nút "Xem tất cả bài giải" → /bai-giai) và "Trắc nghiệm gần đây" (hai nút liền nhau "Xem tất cả" | "Tạo đề" → /trac-nghiem/tao; không dùng cam), lượt giải, tài khoản); 640–1023px là thanh hẹp 72px chỉ biểu tượng; dưới 640px là thanh trên 48px (☰, logo, lượt) cộng tab 4 ô dính đáy cao 64px (Giải bài, Trắc nghiệm, Hỏi đáp, Tiến độ). Dưới 1024px thanh bên đầy đủ là ngăn kéo mở bằng ☰. Mục đang mở đảo nền mực, vạch cam 4px ở mép trái (tab đáy: mép trên). Cột nội dung căn giữa trong phần còn lại; vùng này có lưới riêng neo theo cột của nó. Thanh dính đáy của trang dùng `bottom: var(--dock)` để nằm trên tab đáy.

Nhịp dọc: thanh trên và mỗi hàng điều hướng cao 48px; mọi hàng điều khiển, hàng danh sách, đầu khối, ô thang gợi ý cao 48px (min-h-12 cho ô có thể xuống dòng). Đệm trong khối 12px; khoảng giữa các khối 16px (20–24px trong trắc nghiệm); khoảng trước một mục mới 40–48px. Trang có đệm trên dưới 24px.

Khung soạn ở phiên giải bài dính đáy màn hình (sticky, viền trên 2px mực, nền giấy) để ngón cái với tới; trang hỏi đáp có khung nhập nổi trên lưới như khung đề ở trang chủ (panel: đầu khối "Câu hỏi" + lớp + Gửi ảnh, ô nhập tự cao, chân khối gợi ý phím + nút Gửi cam); trong phiên giải, thang gợi ý nằm trong khung này. Thanh nộp bài trắc nghiệm cũng dính đáy theo cách đó. Trang chủ (giải bài) dồn lời chào và khung đề xuống đáy: khung đề là khối giấy viền mực nổi thẳng trên lưới (không có dải nền hay viền trên), cách đáy 24px (điện thoại: cách tab đáy 16px); ô đề tự cao theo nội dung tới 40% màn rồi cuộn. Trang chủ không liệt kê bài gần đây (đã có ở thanh bên và /bai-giai). Trên điện thoại, khi bàn phím mở thì tab đáy ẩn.

Điểm gãy: 400px (hiện chữ "Còn" và tên người dùng ở thanh trên), 640px (tiêu đề lớn hơn, đáp án trắc nghiệm thành 2 cột, hiện ngày trong danh sách).

**Hạn chế đã biết:** căn dọc theo lưới 24px chỉ là cố gắng tốt nhất. Viền 2px cộng vào chiều cao khối làm các khối không phải bội số chính xác của ô, và nội dung chữ có chiều cao tự nhiên. Chỉ mép ngang của cột là khớp lưới chính xác.

### Named Rules
**The Two-Cell Row Rule.** Hàng tương tác cao 48px (hai ô); nút nhỏ 36px chỉ dùng trong dải xác nhận hoặc thanh phụ.

## Elevation & Depth

Hoàn toàn phẳng. Không có box-shadow tạo chiều sâu ở bất kỳ đâu. Chiều sâu duy nhất là khối giấy đặc che lưới phía sau, và đảo màu nền (ink) cho thứ đang chọn hoặc đã mở. Box-shadow duy nhất trong hệ là viền trong 1px cam khi trường nhập được focus (`inset 0 0 0 1px`), dùng để làm dày viền chứ không phải để nổi.

### Named Rules
**The Paper Covers Grid Rule.** Một khối "có mặt" là khối có nền giấy và viền mực; nó không nổi lên, nó che lưới.

## Shapes

Góc 0 ở mọi nơi: nút, trường nhập, khối, tag, ô chọn đáp án, ô đánh dấu gợi ý trong danh sách. Viền chuẩn 2px mực; nét phụ 2px màu rule giữa các hàng; tag và ô đánh dấu nhỏ dùng 1.5px. Viền gạch đứt (2px rule) chỉ cho trạng thái rỗng và ghi chú phụ trong khối.

Nhóm nút liền nhau chia chung viền: nút thứ hai lùi -2px hoặc chỉ vẽ viền trái, để hai nút trông như hai ô của cùng một hàng. Tab điều hướng đáy là lưới 4 ô chia bằng viền 2px.

Ký hiệu nét chéo: một đường chéo từ trên trái xuống dưới phải, dày 2.5px trong nút chính (ô 16px) và 3px khi phủ cả thang gợi ý hoặc ở góc khung tự giải. Biểu tượng là SVG nét vuông (miter / square cap), không bo.

### Named Rules
**The Zero Radius Rule.** Không có border-radius ở bất kỳ phần tử nào của giao diện.

**The Diagonal Means Go Rule.** Nét chéo cam chỉ mang một nghĩa: đi tiếp (trên nút chính). Không dùng làm trang trí, không vạch qua thang gợi ý.

## Components

### Buttons
Vuông, đặc, đậm; như ô được tô trên giấy.
- **Shape:** góc vuông (0), viền mực 2px, cao 48px, đệm ngang 18px, chữ 0.9375rem 700, không xuống dòng.
- **Primary:** nền cam, chữ mực cố định, kèm nét chéo 16px ở cuối nhãn. Hover sáng lên signal-hover. Khóa: nền cam nhạt, viền cam, chữ mực phụ, nét chéo cam.
- **Mặc định:** nền giấy, chữ mực; hover nền wash. Khóa: chữ mực phụ, viền rule.
- **Ink:** nền mực, chữ giấy; hover giảm độ mờ 0.9. Dùng cho hành động phụ đứng cạnh nút cam ("Chụp đề") và xác nhận trong dải hỏi lại.
- **Nhỏ:** cao 36px, đệm 12px, chữ 0.8125rem.
- **Focus:** vòng 2px cam, lệch 2px (toàn cục). Chuyển màu 120ms ease-out.

### Links
Chữ 600 màu mực, gạch chân 2px cam lệch 4px; hover gạch dày 3px.

### Tags
Thẻ vuông viền 1.5px mực, đệm 2px 8px, chữ 0.75rem 700. Biến thể: viền rule cho thông tin phụ (chủ đề, dạng bài); nền cam + chữ mực cố định cho "Tự giải"; nền mực cho "Lời giải"; viền và chữ bad khi hết lượt hoặc sắp hết giờ.

### Cards / Containers (panel)
- **Corner Style:** vuông.
- **Background:** giấy (che lưới).
- **Shadow Strategy:** không (xem Elevation & Depth).
- **Border:** 2px mực; hàng bên trong cách nhau bằng 2px rule; đầu khối tách bằng 2px mực.
- **Internal Padding:** 12px; đầu khối cao 48px, tiêu đề display 1.125rem; đầu khối "Lời giải" đảo nền mực.

### Inputs / Fields
- **Style:** viền 2px mực, nền giấy, góc vuông, đệm 10px 12px; placeholder mực phụ; caret cam. Nhãn 0.8125rem 600 đặt trên, cách 6px.
- **Focus:** viền chuyển cam và dày thêm 1px bằng viền trong (120ms).
- **Select:** bỏ giao diện hệ thống, mũi tên là tam giác mực vẽ bằng gradient.
- **Textarea đề bài:** nằm trong panel không viền riêng, chữ 1.0625rem; focus phủ cam nhạt 40%.

### Alerts
Viền 2px bad, nền bad-wash, chữ mực 0.875rem, đệm 8px 12px. Khung chờ phụ huynh dùng cùng cấu trúc với warn / warn-wash.

### Navigation
Thanh trên cao 48px: logo chữ "Gia sư **Toán**" (display 1.375rem, chữ "Toán" cam), ô lượt còn lại là tag, tên người dùng ẩn dưới 400px. Bên dưới là hàng 3 tab bằng nhau, viền 2px mực, chia bằng viền trái 2px; tab đang mở đảo nền mực chữ giấy với vạch cam 4px ở đáy; tab khác hover wash.

### Thang gợi ý (Hint Ladder, signature)
Một hàng ô trong khung viền 2px mực: N ô "Gợi ý 1..N" bằng nhau và một ô "Lời giải" rộng 1.35 lần. Ô đã mở: nền mực, chữ giấy, lấp đầy theo đường chéo khi xuất hiện. Ô kế tiếp: là nút, nền cam nhạt với viền trong 2px cam, hover tô cam đặc. Ô chưa tới: chữ mực phụ. Ô "Lời giải" khi chưa mở: chữ gạch chân rule; đã mở: nền mực. Khi học sinh tự giải: ô cuối thành cam "Tự giải"; không vẽ nét chéo vạch qua thang (người dùng đã bỏ). Thang nằm trong khung soạn dính đáy.

Chuyển động: ô lấp theo clip-path tam giác mở rộng, 420ms `cubic-bezier(0.16, 1, 0.3, 1)`; tắt hoàn toàn khi người dùng chọn giảm chuyển động.

### Khối tin nhắn (Message Block)
Panel chia 2 cột: ô vuông 48px bên trái và nội dung bên phải ngăn bằng viền 2px mực. Ô trái mang nghĩa: gợi ý là ô cam với số display 1.5rem; phán định là ô màu trạng thái (ok / warn / bad, hoặc cho câu hỏi lại) với biểu tượng SVG nét vuông màu giấy. Nhãn khối 0.75rem 700 trên nội dung. Tin nhắn của học sinh là khối viền mực nền wash, căn phải, rộng tối đa 85%. Cùng cấu trúc ô-trái-nội-dung-phải được dùng cho câu hỏi trắc nghiệm (ô số câu tô mực khi đã trả lời; tô ok/bad khi chấm).

Danh sách bài gần đây dùng một biến thể nhỏ: mỗi gợi ý đã dùng là một ô vuông 10px viền 1.5px mực, tô đặc khi đã dùng.

### Nội dung toán (Markdown của gia sư)
Không thuộc thế giới thị giác nhưng là quy tắc nội dung: đoạn văn line-height 1.7, tối đa 68ch, danh sách marker vuông màu cam, bảng viền 1.5px rule. Công thức KaTeX trong dòng lớn 1.08em; đoạn có phân số tự giãn line-height 2.1 để tử/mẫu không chạm dòng trên dưới; công thức khối cuộn ngang khi tràn.

## Do's and Don'ts

### Do:
- **Do** dựng mọi khối mới bằng viền mực 2px, góc 0, nền giấy, và cho hàng tương tác cao 48px.
- **Do** giữ cột nội dung ở 672px hoặc 432px với độ rộng làm tròn xuống bội số 24px để mép cột khớp lưới.
- **Do** dành cam cho đúng một hành động chính mỗi màn, và đặt chữ on-signal (#0b1f3a) trên nền cam.
- **Do** ghép nút liền nhau chung viền như các ô trên cùng một hàng.
- **Do** dùng ô vuông trái (48px) để mang nghĩa của một khối: số gợi ý, phán định, số câu.
- **Do** dùng màu trạng thái chỉ khi đang báo đúng/sai/chờ/lỗi.
- **Do** tắt chuyển động ladder-fill khi prefers-reduced-motion.

### Don't:
- **Don't** dùng border-radius, box-shadow đổ bóng, hay gradient trang trí.
- **Don't** đặt chữ thường màu cam lên nền giấy; cam làm chữ chỉ ở cỡ tiêu đề.
- **Don't** dùng màu mực biến đổi (ink) làm chữ trên nền cam; ở chế độ tối nó thành màu sáng.
- **Don't** thêm nhãn nhỏ in hoa phía trên tiêu đề (kicker/eyebrow); tiêu đề display đứng một mình.
- **Don't** dùng nét chéo cam vì mục đích trang trí; nó chỉ nghĩa là "đi tiếp".
- **Don't** thêm chuyển động khác ngoài lấp ô thang gợi ý và chuyển màu 120ms khi rê chuột/focus.
