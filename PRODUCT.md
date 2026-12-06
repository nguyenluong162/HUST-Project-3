# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: học sinh lớp 5–8 tự dùng điện thoại (đôi khi máy tính) ở nhà buổi tối, khi bí một bài tập Toán về nhà, ôn kiểm tra hoặc luyện thi vào lớp 6. Giao diện được thiết kế cho lứa tuổi này: hợp tuổi nhưng không trẻ con.

Secondary (đã có trong SRS, không phải đối tượng thiết kế chính):
- Học sinh lớp 1–4 học cùng phụ huynh; lớp 9–12 tự học luyện thi.
- Phụ huynh: xác nhận đồng ý qua email (bắt buộc với học sinh dưới 16 tuổi), mua gói Premium.
- Quản trị viên: vận hành hệ thống.

## Product Purpose

Gia sư Toán lớp 1–12 (trọng tâm lớp 5–8) theo SGK Kết nối tri thức. Học sinh chụp hoặc nhập đề, được dẫn dắt giải từng bước bằng gợi ý tăng dần trước khi xem lời giải. Thành công là học sinh tự làm ra bước giải, không chỉ chép đáp án.

## Positioning

Không đưa đáp án ngay: AI lập kế hoạch giải ẩn, rồi đưa gợi ý 3 mức (định hướng → bước tiếp theo → gần lời giải), kiểm tra từng bước học sinh tự viết, và che gợi ý nếu lộ đáp án. Bám sát thuật ngữ và cách trình bày của SGK Kết nối tri thức.

## Operating Context

- Mobile-first, màn rộng tối thiểu 360 px; học sinh chủ yếu chụp đề bằng điện thoại.
- Giờ dùng cao điểm 17:00–23:00 (làm bài tập buổi tối).
- Luồng chính: trang chủ → chụp/nhập đề → chọn lớp → phiên giải bài (gợi ý 1/2/3, gửi bước giải, xem lời giải, hỏi thêm).
- Phụ huynh nhận email xin phép và bấm link đồng ý.

## Capabilities and Constraints

- Hiện có: trang chủ (nhập/chụp đề), phiên giải bài từng bước, hỏi đáp Toán tự do (streaming), đăng nhập/đăng ký, hồ sơ học tập (/bat-dau), tài khoản, phụ huynh đồng ý, hạn mức theo gói Free/Premium.
- Theo SRS, sẽ có: trắc nghiệm, flashcard ôn tập ngắt quãng, chấm bài làm, tài liệu, tiến độ, quản trị.
- Toàn bộ nội dung tiếng Việt; công thức hiển thị bằng LaTeX (KaTeX) trong Markdown do model sinh ra.
- Chỉ môn Toán; câu hỏi ngoài Toán được từ chối nhẹ nhàng.
- Từ trang chủ đến lúc chụp đề tối đa 2 thao tác (NFR-UX-04).
- Chưa có dịch vụ email thật; email lưu ở bảng OutboundEmail, xem tại /dev/email.
- Giá gói Premium và hạn mức cuối cùng: chưa chốt.

## Brand Commitments

Chưa có tên chính thức, logo hay màu thương hiệu. Tên tạm "Gia sư AI – Toán". Nhận diện được phép đề xuất mới.

## Evidence on Hand

Chưa có người dùng thật, lời chứng thực, số liệu hay báo chí. Không được bịa các nội dung này.

## Product Principles

1. Gợi ý trước, lời giải sau: giao diện khuyến khích tự nghĩ, không đẩy học sinh tới đáp án.
2. Gỡ bí nhanh: từ lúc mở app đến lúc có đề trên màn hình phải ngắn nhất có thể.
3. Toán phải đọc rõ: công thức, phân số, bước giải hiển thị chuẩn trên màn điện thoại.
4. Tôn trọng người học nhỏ tuổi: an toàn dữ liệu, có phụ huynh đồng ý, không thao túng bằng gamification.

## Accessibility & Inclusion

WCAG 2.1 AA (tương phản, bàn phím, nhãn cho trình đọc màn hình). Có chế độ tối. Người dùng là trẻ vị thành niên (Nghị định 13/2023/NĐ-CP).
