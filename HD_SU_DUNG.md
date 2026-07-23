# 🚀 BỘ ĐÓNG GÓI & PARSER TỰ ĐỘNG DỮ LIỆU EXCEL CTĐT

Hệ thống cho phép bạn **chỉ cần thêm/thay thế file Excel `.xlsx`** (ví dụ: `Mon_hoc_CTDT_2413506.xlsx` hoặc bất kỳ file nào của trường) là hệ thống sẽ **TỰ ĐỘNG PHÂN TÍCH, NẠP DỮ LIỆU VÀ TÍNH ĐIỂM HOÀN HẢO**.

---

## 🌟 CÁC CÁCH SỬ DỤNG (CHỌN 1 TRONG 2 CÁCH)

### CÁCH 1: Nạp trực tiếp trên Giao Diện Web (Dễ nhất - Không cần cài đặt gì)
1. Mở file `index.html` trong trình duyệt.
2. Nhấn nút **"Tải Lên Excel (.xlsx)"** màu xanh ở góc trên bên phải (hoặc **kéo thả file `.xlsx`** trực tiếp vào trang web).
3. Hệ thống sẽ tự động phân tích:
   - Thông tin sinh viên (MSSV, Lớp)
   - Tín chỉ yêu cầu của các Khối kiến thức
   - Danh sách tất cả môn học, số tín chỉ & điểm số hiện tại.
4. Mọi thông tin được tính toán ngay lập tức và lưu lại trên máy của bạn.

---

### CÁCH 2: Dùng Bộ Parser Tự Động (Python Packaged Parser - Hoạt động Offline 100%)
1. Chép file `.xlsx` của bạn vào cùng thư mục với ứng dụng này.
2. **Nhấp đúp chuột vào file `run_parser.bat`** (trên Windows).
3. Bộ Parser sẽ tự động:
   - Quét file `.xlsx` trong thư mục.
   - Giải mã và trích xuất cấu trúc dữ liệu.
   - Đóng gói và cập nhật tự động vào `data.js`, `courses.json` và `parsed_data.json`.
   - Tự động mở trang web `index.html` trên trình duyệt.

*(Hoặc chạy lệnh trong terminal: `python parse_excel.py`)*

---

## 📁 CẤU TRÚC BỘ ĐÓNG GÓI

- `index.html`: Giao diện ứng dụng chính (tích hợp SheetJS Excel Parser).
- `app.js`: Xử lý logic tính GPA, quy đổi điểm, mô phỏng mục tiêu & Parser trình duyệt.
- `styles.css`: Hệ thống giao diện hiện đại, glassmorphic đẹp mắt.
- `parse_excel.py`: **Bộ Parser độc lập bằng Python (Không cần cài pip hay thư viện ngoài)**.
- `run_parser.bat`: File thực thi 1-click cho người dùng Windows.
- `data.js`: File chứa dữ liệu sau khi đóng gói từ Excel.
- `courses.json` & `parsed_data.json`: Dữ liệu JSON đóng gói chuẩn.

---

## 🎯 CÁC CỘT TRONG FILE EXCEL ĐƯỢC BỘ PARSER NHẬN DIỆN TỰ ĐỘNG
Bộ Parser hỗ trợ tìm kiếm linh hoạt các cột theo tên (không phân biệt chữ hoa/thường):
- **Stt**
- **Mã sinh viên** / **MSV**
- **Mã lớp** / **Lớp**
- **Khối kiến thức**
- **BB/TC** (Bắt buộc / Tự chọn)
- **Số TC Y/c** (Số tín chỉ yêu cầu của khối)
- **Mã môn học**
- **Tên môn học**
- **Số tín chỉ**
- **Điểm số** (Hệ 10)
- **Điểm chữ** (A, B+, B, C+, C, F)
- **Điểm đạt** / **Xét TCTD**
