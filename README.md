# Ruby Academy

**Kết nối Supabase và sao lưu:** xem [SUPABASE-SETUP.md](SUPABASE-SETUP.md). Khi đặt `SUPABASE_URL`, ứng dụng dùng Supabase Auth, Postgres và Storage. Nếu chưa cấu hình, website tiếp tục dùng cơ sở dữ liệu máy chủ hiện có.

Cổng học tiếng Anh cho học sinh tiểu học và THCS. Gồm bài học theo cấp độ, thông tin kỳ thi Cambridge, câu hỏi luyện tập, điểm danh, điểm Ruby, đổi quà và trang quản lý giáo viên.

## Chạy trên máy

Cần Node.js 22.13 trở lên (đã kiểm tra với Node.js 24).

1. Mở PowerShell trong thư mục dự án.
2. Chạy `npm start`.
3. Mở http://127.0.0.1:3000 .
4. Lần đầu, lấy mã thiết lập giáo viên hiển thị trong cửa sổ PowerShell. Chọn tên học viên ở góc trên, sau đó chọn **Thiết lập giáo viên**. Tạo tài khoản, đăng nhập và thêm học viên tại **Quản lý trung tâm**.

Trang tổng quan ban đầu là hồ sơ mẫu lưu trong trình duyệt. Tài khoản thật và dữ liệu học được lưu trong `data/ruby.sqlite`. Sao lưu tệp này định kỳ khi máy chủ đã dừng. Mã thiết lập thay đổi mỗi lần khởi động nếu chưa đặt biến môi trường `RUBY_SETUP_CODE`. Chỉ một tài khoản giáo viên được thiết lập ban đầu.

## Quy tắc điểm

- Điểm danh một lần mỗi ngày theo giờ Việt Nam, nhận 5 điểm.
- Hoàn thành mỗi bài học hoặc nộp bài luyện của mỗi cấp độ lần đầu nhận 10 điểm.
- Đổi quà trừ điểm khi gửi yêu cầu. Giáo viên duyệt hoặc từ chối, khi từ chối điểm được hoàn lại.
- Giáo viên có thể tạo tài khoản học viên và thêm bài học. Mật khẩu được băm, phiên đăng nhập dùng cookie HttpOnly.
- Giáo viên có thể tạo đề trắc nghiệm tối đa 100 câu tại **Quản lý trung tâm**. Mỗi dòng gồm câu hỏi, ba lựa chọn và đáp án, phân cách bằng dấu `|`.

## Kiểm tra và triển khai

Chạy `npm test` để kiểm tra các luồng tài khoản, quyền, điểm danh, bài học, luyện tập và đổi quà. `npm run build` tạo Worker ESM trong `dist/server/index.js`. Bản Worker cần binding D1 tên `DB`, migration trong `drizzle/` và biến bí mật `RUBY_SETUP_CODE` để thiết lập giáo viên. Với máy chủ Internet, cần cấu hình HTTPS, giới hạn thử đăng nhập, sao lưu và chính sách bảo vệ dữ liệu học sinh trước khi đưa vào sử dụng thực tế.

Chạy `npm run test:supabase` để kiểm tra bộ kết nối với dịch vụ mô phỏng. SQL Supabase nằm trong `supabase/migrations/`. Bản nháp đáp án được lưu trên thiết bị cho đến khi máy chủ xác nhận nộp bài.

Trên Sites riêng tư, có thể bật `RUBY_SITE_BOOTSTRAP=true` để chủ Site đã đăng nhập thiết lập tài khoản giáo viên đầu tiên. Sau khi tạo tài khoản, mục thiết lập sẽ tự ẩn.

Nội dung luyện tập là câu hỏi mẫu tự soạn. Thông tin thể lệ liên kết đến Cambridge English để giáo viên xem bản chính thức mới nhất.
