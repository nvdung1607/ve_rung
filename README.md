# Về Rừng / Back to the Wild — Nền tảng Website & Hệ thống Vận hành Tour Trekking

> **Slogan:** *"Chúng ta không chỉ lên rừng vì yêu cây cối hay chán phố thị. Con người đã sống trong rừng hàng triệu năm, so với chỉ vài trăm năm của đô thị hiện đại. Chúng ta chỉ là những con vượn đang nhớ nhà."*  
> **Môi trường:** 100% Web Responsive (Mobile & Desktop — không cần PWA)

---

## 1. Công nghệ & Kiến trúc Hệ thống

- **Framework:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4.
- **Kiến trúc FE / BE:** Full-stack trong 1 dự án Next.js duy nhất (đặt sau Nginx trên VPS Ubuntu). Frontend (`src/components/`, `src/app/`) giao tiếp với Backend (`src/app/api/`) qua **RESTful API (HTTP + JSON)** với xác thực **HttpOnly Cookie (`verung_ops_session` ký HMAC-SHA256)**.
- **Cơ sở dữ liệu Vận hành:** **SQLite (`node:sqlite` — chế độ WAL, `FOREIGN KEYS ON`, ACID Transaction)** tại `data/ve-rung-ops.db` gồm **11 bảng chuẩn hóa**.
- **Dữ liệu CMS Public:** Lưu dạng JSON tại `data/` (`tours.json`, `products.json`, `trip-stories.json`, `feedbacks.json`, `site-settings.json`, `peaks-3d.json`, `peaks-weather.json`).
- **Tối ưu Ảnh Upload (`sharp`):** Tự động xoay đúng chiều EXIF, resize chiều ngang tối đa `1600px`, nén sang `.webp` chất lượng `82%` (giữ nguyên `.gif` động).
- **Thời tiết & Săn mây:** Open-Meteo Batch API (ECMWF/GFS), cache server 30 phút, chấm điểm săn mây (trần 90%) & điểm đẹp (trần 9.0/10), xuất ảnh PNG bằng `html-to-image`.

---

## 2. Khởi chạy Nhanh & Cấu hình Môi trường

### Cài đặt & Chạy Production
```bash
npm install
npm run build
npm run start
```
- **Truy cập máy tính:** `http://localhost:3000`
- **Truy cập điện thoại cùng Wi-Fi:** `http://<IP-LAN>:3000`

### Biến môi trường (`.env.local`)
| Biến | Ý nghĩa | Mặc định / Ghi chú |
| :--- | :--- | :--- |
| `ADMIN_SECRET` | Khóa bí mật ký cookie session | Nên đặt chuỗi ngẫu nhiên dài khi chạy thật |
| `ADMIN_PASSWORD` | Mật khẩu dự phòng `/admin` | `verung2026` |
| `NEXT_PUBLIC_SITE_URL` | Domain công khai | `http://localhost:3000` |
| `LEAD_WEBHOOK_URL` | Webhook nhận Lead (n8n/Make/Zapier) | Tùy chọn |
| `LEAD_WEBHOOK_SECRET` | Header `X-VeRung-Signature` | Tùy chọn |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Bắn thông báo Lead mới về Telegram | Tùy chọn |
| `VIETQR_BANK_ID` / `VIETQR_ACCOUNT_NO` / `VIETQR_ACCOUNT_NAME` | Cấu hình sinh mã QR thanh toán VietQR | Mặc định `MB` / `0912000111` |

### Tài nguyên Server & Sao lưu Dữ liệu
- **Mức RAM đo thực tế:** ~**180 MB** ở trạng thái chạy Production bình thường; ~**220–400 MB** khi có tải đồng thời + nén ảnh `sharp`; ~**700 MB – 1.2 GB** trong lúc `npm run build`.
- **VPS đề xuất:** Tối thiểu **1 vCPU / 1 GB RAM + 2 GB Swap**; khuyến nghị **2 vCPU / 2 GB RAM** (Ubuntu + Nginx + SSL).
- **An toàn dữ liệu:** Không dùng chung `data/ve-rung-ops.db` giữa môi trường Test và Production. Thiết lập cron sao lưu định kỳ thư mục `data/` và `public/uploads/` ra Google Drive / Cloudflare R2 (hoặc tách DB lên Turso/Supabase khi mở rộng quy mô lớn).

---

## 3. Cổng Đăng nhập Nội bộ (`/login`) & Phân quyền (RBAC)

| Vai trò | Role Code | Tài khoản mẫu | Mật khẩu | Trang được phép vào | Quyền tạo tài khoản |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin Chính (Giám đốc)** | `super_admin` | `admin` | `verung2026` | `/admin`, `/sale`, `/leader` | Tạo `admin`, `accountant`, `sale`, `leader` |
| **Điều hành Tour** | `admin` | `admin2` | `123456` | `/admin`, `/sale`, `/leader` | Tạo `accountant`, `sale`, `leader` |
| **Kế toán / Tài chính** | `accountant` | `ketoan1` | `123456` | `/admin` | Không |
| **Sale / CSKH** | `sale` | `sale1` / `sale2` | `123456` | `/sale` | Không |
| **Leader / Hướng dẫn viên** | `leader` | `leader1` / `leader2` / `leader3` | `123456` | `/leader` | Không |

---

## 4. Toàn bộ Phân hệ & Chức năng

### A. Website Khách hàng (Public)
- `/` — Trang chủ: Hero + Slogan, Bản đồ Địa hình 3D tương tác 16 đỉnh núi (`PeakExplorer3D`), Danh mục 25+ cung đường có bộ lọc (`TourCatalog`), Timeline hành trình & Cảm nhận (`JourneyTimeline`).
- `/tours/[slug]` — Chi tiết Tour: Thư viện 8 ảnh Bento + Lightbox, Mô phỏng độ cao, Lịch trình, Chi phí, Form đặt tư vấn (đẩy thẳng vào Lead Pipeline + Webhook/Telegram).
- `/thoi-tiet` — Dự báo Thời tiết & Săn mây 15 đỉnh (Top 5 đẹp nhất, 24h mưa/mây, bảng 10/16 ngày, xếp hạng đỉnh, 3 biểu đồ SVG, xuất ảnh PNG).
- `/products`, `/products/[id]` — Cửa hàng phụ kiện & đồ trek.
- `/nhat-ky`, `/nhat-ky/[slug]` — Nhật ký chuyến đi & đánh giá khách hàng.
- `/danh-gia` — Khách hàng gửi cảm nhận thực tế.
- `/chuyen-di/[code]?t=[token]` — **Cổng Khách hàng Magic Link** (không cần mật khẩu): tự điền CCCD, ngày sinh, y tế, ăn chay/dị ứng, điểm đón, tên khắc huy chương, **ký điện tử Bản Miễn trừ Trách nhiệm (E-Waiver)** và quét mã **VietQR**.

### B. Trang Quản trị & Điều hành (`/admin` — Sidebar 4 Nhóm, 7 Mục)
1. **Tổng quan:** 4 KPI (Tour đang đi, Tour sắp khởi hành, Doanh thu/Công nợ, Giao dịch chờ duyệt) + cảnh báo đoàn `< minGuests`, giữ chỗ 24h chưa cọc, khách chưa ký E-Waiver.
2. **Chuyến đi:** Phân 4 tab (`Đang đi` | `Sắp tới` | `Đã hoàn thành` | `Đã hủy`), lọc theo Cung & Leader; Modal 3 tab (*Danh sách khách + lọc + 4 nút Export CSV Bảo hiểm / Biên phòng / Huy chương / Điểm đón*, *Sửa hậu cần Xe/Porter/Lán/Zalo*, *Tài chính & P&L chuyến*).
3. **Khách hàng & Lead:**
   - *CRM Khách hàng 360°:* Lọc đa chiều theo **Từng cung đường**, **Từng tháng**, **Sale**, **Hạng thành viên** + Hồ sơ chi tiết 360° (lịch sử mọi cung đã đi, tổng chi tiêu, ví bảo lưu) + Xuất Excel.
   - *Lead hỏi tour:* Theo dõi toàn bộ Lead & phân công lại Sale phụ trách.
4. **Đội ngũ Sale & Leader:**
   - *Đội ngũ Sale:* Tiến độ KPI, doanh số, hoa hồng, danh sách đơn & Form chỉnh sửa trực tiếp hồ sơ/KPI/tỷ lệ hoa hồng/mật khẩu.
   - *Đội ngũ Leader:* Cấp bậc (`Main/Sup/Trainee`), sở trường, lịch `Đang đi / Sắp dẫn / Đã xong`, bảng lương & Form chỉnh sửa hồ sơ.
5. **Tài khoản & Audit Log:** Tạo/Khóa/Mở tài khoản theo RBAC + Nhật ký Hệ thống bất biến (`audit_logs`) có tìm kiếm.
6. **Tài chính & Lương:** Duyệt bill thanh toán, duyệt chi hộ Leader, P&L & Quyết toán chuyến đi, Tổng hợp & Xuất Excel **Bảng lương Leader + Hoa hồng Sale**.
7. **Quản trị Website (CMS):** Gom `Tours`, `Cửa hàng`, `Nhật ký`, `Feedback`, `Trang chủ & Webhook`, `Log Lead Web`.

### C. Trang Sale & CSKH (`/sale`)
- **KPI & Nhắc việc:** Tiến độ doanh số tháng, Lead mới, Giữ chỗ 24h, Khách chưa ký E-Waiver.
- **Lead Pipeline:** 6 trạng thái (`Mới` → `Đã liên hệ` → `Cân nhắc` → `Giữ chỗ` → `Đã chốt` → `Rớt đơn`), nhật ký tư vấn nhiều dòng, chuyển thẳng thành Booking.
- **Lịch trống & Tạo Booking:** Nhận diện khách cũ qua SĐT, trừ ví bảo lưu, đặt theo nhóm (`groupCode`), giữ chỗ 24h hoặc chốt cọc, tự sinh **Magic Link** & **Mã VietQR**.
- **Đơn của tôi & CRM riêng:** Lọc theo Cung/Ngày/Trạng thái, bổ sung thanh toán, đổi ngày/đổi cung, hủy & bảo lưu cọc; chỉ xem khách do mình phụ trách.

### D. Trang Leader (`/leader`)
- **Trang chủ & Lịch trình:** Tour sắp dẫn, cảnh báo y tế/ăn chay/sinh nhật, đồng đội `Main/Sup`, thông tin xe/tài xế/porter, Zalo QR phóng to, nút `Hiện chi tiết`.
- **Điểm danh Điểm đón:** Hỗ trợ điểm danh đơn hoặc **ghép nhiều đoàn cùng xe**, nhóm theo điểm đón, gọi điện 1 chạm, thu hộ tiền mặt/CK tại điểm đón.
- **Chi hộ, CTV & Lương:** Nhập chi hộ thực tế, chốt khách CTV (4% khách mới / 1% khách cũ có watermark), bảng lương theo tháng.

---

## 5. Danh sách API Routes (`src/app/api/`)

- **Vận hành (SQLite):** `/api/ops/auth`, `/api/ops/workspace`, `/api/ops/users`, `/api/ops/departures`, `/api/ops/bookings`, `/api/ops/checkins`, `/api/ops/payments`, `/api/ops/expenses`, `/api/ops/leads`, `/api/ops/magic`
- **CMS & Public:** `/api/admin/auth`, `/api/admin/data`, `/api/admin/upload` (`sharp` → `.webp`), `/api/leads`, `/api/feedbacks`, `/api/weather`
