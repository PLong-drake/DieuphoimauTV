# DieuphoimauTV — Hệ thống Điều phối & Theo dõi Mẫu Xét nghiệm (TV Lab)

Ứng dụng web full-stack quản lý và điều phối mẫu xét nghiệm từ xa giữa **Trung tâm Xét nghiệm Y khoa (Lab)** và các **Phòng khám / Bệnh viện Đối tác**.

## Tính năng chính
- **Trang giới thiệu Lab (`/`)**: Thông tin năng lực, quy trình điều phối mẫu từ xa 4 bước, danh mục chuyên khoa xét nghiệm.
- **Tài khoản riêng & Bảng giá riêng theo từng đơn vị (`/login`, `/partner/pricing`, `/lab/pricing`)**:
  - Mỗi đối tác đăng nhập tài khoản riêng chỉ thấy dữ liệu & bảng giá riêng của đơn vị mình.
  - Lab có thể cấu hình giá riêng cho từng xét nghiệm theo từng đối tác (hoặc áp chiết khấu nhanh theo %).
- **Gửi mẫu linh hoạt (`/partner/submit`)**:
  - Nhập trực tiếp trên biểu mẫu (tự động áp giá riêng & gợi ý loại ống cần lấy).
  - Upload file Excel (`.xlsx`/`.xls`/`.csv`): có nút tải file mẫu, tự động gom các dòng cùng `MaCase` thành từng Case riêng biệt kèm danh sách xét nghiệm & preview trước khi gửi.
- **In tem Barcode chuẩn Code 128 (`/cases/[id]/barcode`)**: Tự động tách số lượng tem theo từng loại ống mẫu (`EDTA`, `Serum`, `NaF`...), hỗ trợ khổ tem nhiệt `50×30mm`, `40×25mm` và giấy `A4`.
- **Quét Barcode tiếp nhận nhanh tại Lab (`/lab`)**: Hỗ trợ máy quét USB / nhập mã Case để xác nhận nhận mẫu tức thì và gửi thông báo cho đối tác.
- **Tích tiến trình & Upload kết quả (`/lab/cases/[id]`)**: Cập nhật 5 bước tiến trình, báo mẫu lỗi kèm lý do, tích hoàn thành từng xét nghiệm riêng lẻ, upload file kết quả để đối tác tải về.
- **Xuất bảng kê đối soát công nợ Excel (`/api/cases/export`)**.

## Tài khoản dùng thử (mật khẩu: `123456`)
- **Lab Admin:** `lab@tvlab.vn`
- **Đối tác 1 (ưu đãi ~10%):** `pk.antam@partner.vn`
- **Đối tác 2 (ưu đãi ~20%):** `bv.khuvuc@partner.vn`

## Cách chạy trên máy của bạn
Yêu cầu **Node.js 22+**:
```bash
npm install
npm run dev
```
Sau đó mở trình duyệt tại `http://localhost:3000`.
