# Kết nối Supabase cho Ruby Academy

## 1. Đăng nhập Supabase

1. Mở https://supabase.com/dashboard và chọn **Sign in**. Có thể dùng GitHub, ChatGPT hoặc email theo các lựa chọn trên trang.
2. Chọn **New project**, chọn tổ chức, đặt tên Ruby Academy, đặt mật khẩu database mạnh và chọn khu vực gần Việt Nam. Kiểm tra chi phí hiển thị trước khi tạo.
3. Chờ project sẵn sàng. Trong **SQL Editor**, mở và chạy toàn bộ `supabase/migrations/202612250001_ruby.sql`. SQL tạo bảng, quyền và hai bucket riêng tư.
4. Mở **Project Settings → API Keys** hoặc nút **Connect** để lấy Project URL, publishable key và secret key. Khóa secret chỉ dành cho máy chủ.

## 2. Kết nối ứng dụng

Sao chép `.env.supabase.example` thành `.env.supabase.local` và điền các giá trị. `SUPABASE_ANON_KEY` nhận publishable key hoặc legacy anon key. `SUPABASE_SERVICE_ROLE_KEY` nhận secret key hoặc legacy service_role key. Tạo `RUBY_SETUP_CODE` ngẫu nhiên dài ít nhất 32 ký tự. Không đưa tệp này vào Git hoặc gửi khóa qua chat.

Chạy tại máy bằng PowerShell

```powershell
node --env-file=.env.supabase.local server.mjs
```

Mở http://127.0.0.1:3000 . Nếu cơ sở dữ liệu trống, chọn hồ sơ góc trên bên phải → **Thiết lập giáo viên**, nhập mã thiết lập và tạo tài khoản. Giáo viên đăng nhập để tạo học viên, bài học, đề và tải tài liệu.

Với website Sites đã triển khai, đặt bốn biến trên trong môi trường máy chủ của Site, đánh dấu khóa secret và mã thiết lập là bí mật, rồi triển khai lại. Khi `SUPABASE_URL` được đặt, ứng dụng sử dụng Supabase. Khi chưa đặt, bản Sites tiếp tục dùng cơ sở dữ liệu D1 cũ để giữ dữ liệu hiện có. Màn quản lý hiển thị trạng thái này.

## 3. Chuyển dữ liệu cũ nếu đã có học viên

Trước khi đổi môi trường, đăng nhập giáo viên trên bản cũ và tải **Quản lý trung tâm → Sao lưu dữ liệu → Tải JSON**. Giữ bản sao ở nơi an toàn. Sau khi chạy SQL trên một project Supabase trống, kiểm tra và nhập bản sao

```powershell
node --env-file=.env.supabase.local scripts/import-legacy.mjs path-to-backup.json
node --env-file=.env.supabase.local scripts/import-legacy.mjs path-to-backup.json --apply
```

Lệnh đầu chỉ kiểm tra định dạng. Lệnh thứ hai tạo tài khoản Supabase Auth với mật khẩu tạm mới và ghi vào `ruby-migration.credentials.csv`. Mật khẩu cũ không được xuất. Chuyển mật khẩu tạm qua kênh riêng và xóa tệp sau khi bàn giao. Nếu quá trình bị gián đoạn, dùng `--apply --resume` sau khi kiểm tra các tài khoản đã tạo. Trên Windows, giới hạn quyền truy cập thư mục chứa tệp bằng quyền NTFS.

Sau khi kiểm tra dữ liệu và đăng nhập thử trên Supabase, mới chuyển Site sang Supabase. Phiên đăng nhập cũ sẽ hết hiệu lực khi chuyển.

## 4. Tài liệu và sao lưu

Trong **Quản lý trung tâm**, giáo viên chọn **Thêm ảnh / PDF** để gắn tài liệu vào bài học. Tệp được lưu trong bucket riêng tư `ruby-materials`. Database chỉ lưu thông tin và đường dẫn Storage. Học viên đăng nhập để mở tài liệu qua liên kết có thời hạn.

Tài khoản Ruby dùng tên đăng nhập do giáo viên đặt. Supabase Auth lưu một địa chỉ định danh nội bộ tương ứng với tên đó. Học viên có thể đổi mật khẩu trong menu hồ sơ Ruby.

Giáo viên có thể tải JSON hoặc CSV trong mục **Sao lưu dữ liệu**. JSON gồm hồ sơ học tập, điểm, lịch sử, bài học, đề và đường dẫn tệp. CSV gồm kết quả các lần nộp. Bản xuất không chứa mật khẩu hay phiên đăng nhập.

Có thể sao lưu định kỳ về máy với lệnh

```powershell
node --env-file=.env.supabase.local scripts/backup.mjs
```

Để chạy trên máy chủ mỗi ngày, triển khai Edge Function trong `supabase/functions/ruby-backup`, đặt secret `RUBY_BACKUP_KEY` ngẫu nhiên ít nhất 32 ký tự, rồi cấu hình Vault và lịch theo `supabase/cron.example.sql`. Ví dụ dùng Supabase CLI sau khi đăng nhập

```powershell
supabase login
supabase functions deploy ruby-backup --project-ref YOUR_PROJECT_REF --no-verify-jwt
supabase secrets set --project-ref YOUR_PROJECT_REF --env-file .env.backup.local
```

Tệp `.env.backup.local` chứa `RUBY_BACKUP_KEY`. Trong Vault đặt `ruby_project_url` và `ruby_backup_key` với cùng giá trị tương ứng. Sau đó chạy SQL lịch trong SQL Editor. Kiểm tra nhật ký và bucket `ruby-backups` sau lần chạy đầu. Lịch mẫu chạy lúc 02:00 giờ Việt Nam. Chưa có lịch tự động cho đến khi hoàn tất các bước này.

Sao lưu JSON chỉ chứa đường dẫn tài liệu. Hãy sao lưu các đối tượng trong `ruby-materials` riêng sang nơi lưu trữ khác. Bản xuất học tập không thay thế bản sao toàn bộ Supabase Auth hoặc database. Kiểm tra chính sách backup và chi phí của gói Supabase trước khi sử dụng với dữ liệu học sinh thật.
