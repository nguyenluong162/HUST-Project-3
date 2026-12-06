---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/giai","src/app/hoi-dap","src/app/trac-nghiem","src/app/dang-nhap","src/app/dang-ky","src/app/bat-dau","src/app/tai-khoan","src/app/phu-huynh","src/components"]
---

# App shell (toàn bộ màn đăng nhập trở vào)

Mode: Operate. Người dùng: học sinh lớp 5–8 trên điện thoại, buổi tối, đang bí bài. Việc chính: chụp/nhập đề → tự giải từng bước với gợi ý → (khi cần) xem lời giải. Phụ: hỏi đáp, trắc nghiệm, tài khoản, đăng nhập/đăng ký, phụ huynh đồng ý.
Tránh (người dùng xác nhận): quá trẻ con; khô như phần mềm; rối, nhiều chữ. Cảm giác mong muốn: ngồi với gia sư.

## Direction contract

THESIS: Toán được làm trên giấy kẻ ô, nên app dựng thẳng trên lưới ô đó: lưới hiện rõ, mọi khối khớp ô. Từ chối kiểu app học tập bo tròn, nền xám, nút tím.

OWN-WORLD: Nền trắng phủ lưới ô 24px xanh rất nhạt; mực xanh than #0b1f3a; một màu cam #ff5a1f được "dựng" cho hành động chính và ô gợi ý đang mở; xanh lưới #b9cbe6 cho nét phụ. Góc vuông, viền mực 2px, không bóng, không bo. Tiêu đề Chakra Petch đậm, vuông vức; thân chữ Be Vietnam Pro; chữ số đều cột. Một nét chéo cam là dấu "đi tiếp". Tối: nền #0a1424, lưới #15233a, mực #e7eefb, cam #ff7a45.

STORY: Học sinh thấy ngay chỗ dán đề, biết mình còn bao nhiêu lượt, bấm một nút để bắt đầu; trong phiên giải luôn biết đang ở gợi ý mấy và còn cách lời giải bao xa.

FIRST VIEWPORT: Thanh trên: chữ "Gia sư Toán" dựng khối bên trái, ô lượt còn lại bên phải; hàng tab Giải bài/Trắc nghiệm/Hỏi đáp gạch chân bằng ô cam. Tiêu đề lớn "Xin chào <tên>!" chiếm 2–3 hàng ô. Khối đề viền mực: chọn lớp, ô nhập đề, hai nút vuông liền nhau (Chụp đề | Bắt đầu giải, cam, có nét chéo).

FORM: Lưới giấy kẻ ô (challenger crouwel-grid-specimen thắng ở lượt 2, người dùng chọn). seed:2ad73b374cd966a5. Chữ ký: thang gợi ý là một hàng 4 ô lưới (Gợi ý 1, 2, 3, Lời giải) trên đầu phiên giải; ô được dựng đầy khi mở, ô đang chờ có viền cam, bài tự giải xong thì ô cuối thành ô cam "Tự giải" (người dùng bỏ nét chéo vạch qua thang). Chuyển động duy nhất: ô lấp đầy theo đường chéo (clip-path), tắt khi giảm chuyển động. Điều chỉnh có chủ đích: thang gợi ý nằm trong khung soạn dính đáy màn hình thay vì đầu phiên giải, vì ngón cái với tới được trên điện thoại và học sinh luôn thấy mình đang ở gợi ý mấy (STORY); các ô của thang chính là nút mở gợi ý và xem lời giải.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
