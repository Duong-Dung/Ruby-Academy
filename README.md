# Ruby Academy

Trước khi đăng nhập, học viên có thể chọn **Khám phá lộ trình** để thử một câu hỏi ở mỗi cấp độ từ Starters đến PET. Các câu này không tính điểm. Mục **Quên mật khẩu?** hiển thị số liên hệ của trung tâm để phụ huynh nhờ hỗ trợ.

Trang đăng nhập kiểm tra phiên qua `/api/me`. Phần đăng ký và học thử chỉ tải cấp độ và năm học qua `/api/catalog?view=welcome`. Sau khi đăng nhập, ứng dụng tải danh mục đầy đủ. Danh sách tệp tĩnh dùng chung cho máy chủ Node và Worker nằm trong `assets.mjs`.

Trong **Từ vựng**, có thể tìm tiếng Việt không dấu, lọc theo cấp độ, lớp và chủ đề, rồi ôn riêng các từ trả lời sai bằng flashcard. Trong **Luyện đề**, nút **Tiếp tục** cho biết số câu đã trả lời trên thiết bị hiện tại. Khi nộp bài, học viên có thể đối chiếu từng câu với đáp án đúng.

Đăng nhập và đăng ký học viên bằng tên đăng nhập/mật khẩu hoạt động trên cả SQLite lẫn Supabase. Google OAuth đã được gỡ khỏi ứng dụng.

Khu học tập có bài giảng chia theo slide và mục từ vựng với từ loại, nghĩa tiếng Việt, định nghĩa tiếng Anh cùng ví dụ song ngữ. Giáo viên thêm bài giảng và từ mới trong **Quản trị trung tâm**. Định nghĩa mẫu được viết riêng cho Ruby Academy.

Khi đặt `SUPABASE_URL`, ứng dụng dùng Supabase Auth, Postgres và Storage. Nếu chưa cấu hình, dữ liệu lưu trong SQLite trên máy chủ hiện tại; tài khoản không tự đồng bộ sang máy chủ khác.

Cổng học tiếng Anh cho học sinh tiểu học và THCS. Gồm bài học theo cấp độ, thông tin kỳ thi Cambridge, câu hỏi luyện tập, điểm danh, điểm Ruby, đổi quà và trang quản lý giáo viên.

## Bài giảng lớp 1 đến lớp 9

Trong **Lớp học của tôi**, chọn **Tất cả các lớp** để chuyển khối. Bộ khởi đầu trong `curriculum.mjs` có 4 bài mỗi khối. Mỗi bài gồm 6 slide với từ vựng, mẫu câu, hội thoại, hoạt động nói và 2 câu ôn tập. Cấp độ Cambridge là gợi ý. Thiết bị cần có giọng đọc tiếng Anh để dùng chức năng nghe.

Giáo viên có thể đính kèm tài liệu vào bài có sẵn hoặc tạo bài riêng và chọn khối. Khi sửa nội dung trong mã nguồn, giữ nguyên mã bài để bảo toàn liên kết với tài liệu và tiến độ. Không cần đổi cấu trúc cơ sở dữ liệu. Hằng số `retiredLesson` trong `catalog.mjs` ẩn bài thử cũ và tệp đi kèm theo đúng mã bài, dữ liệu gốc vẫn còn trong kho lưu trữ.

## Chạy trên máy

Cần Node.js 22.13 trở lên (đã kiểm tra với Node.js 24).

1. Mở PowerShell trong thư mục dự án.
2. Chạy `npm start`.
3. Mở http://127.0.0.1:3000 .
4. Website mở trang đăng nhập. Với SQLite lần đầu, đặt một mật khẩu quản trị riêng bằng `RUBY_ADMIN_PASSWORD` trước khi chạy lệnh reset bên dưới. Quản trị viên vào **Quản trị trung tâm** để tạo và quản lý tài khoản.

Khi chạy `npm start`, tài khoản và dữ liệu học lưu trong SQLite tại `data/ruby.sqlite`. Khi chạy `npm run start:supabase`, chúng lưu trên Supabase. Hai nơi lưu dữ liệu độc lập nhau.

Để đặt lại tài khoản và lịch sử học trong SQLite, dừng máy chủ rồi chạy trong PowerShell:

```powershell
$env:RUBY_ADMIN_PASSWORD = "Use-a-unique-password-of-at-least-16-characters"
npm run reset:admin
Remove-Item Env:RUBY_ADMIN_PASSWORD
```

Để đặt lại tài khoản và lịch sử học trong Supabase, dùng `npm run reset:admin:supabase` thay cho `npm run reset:admin`. Các lệnh reset giữ bài học, đề và tệp đã tải lên.

## Quy tắc điểm

- Điểm danh một lần mỗi ngày theo giờ Việt Nam, nhận 5 điểm.
- Hoàn thành mỗi bài học hoặc nộp bài luyện của mỗi cấp độ lần đầu nhận 10 điểm.
- Đổi quà trừ điểm khi gửi yêu cầu. Giáo viên duyệt hoặc từ chối, khi từ chối điểm được hoàn lại.
- Giáo viên có thể tạo tài khoản học viên và thêm bài học. Mật khẩu được băm, phiên đăng nhập dùng cookie HttpOnly.
- Quản trị viên có thể tạo đề trắc nghiệm tối đa 100 câu tại **Quản trị trung tâm**. Mỗi dòng gồm câu hỏi, ba lựa chọn và đáp án, phân cách bằng dấu `|`.
- Mỗi bộ luyện Cambridge có 10 câu. Bài làm và lịch sử gắn với tài khoản đã đăng nhập.

## Kiểm tra và triển khai

Để làm mới bài nghe có nguồn mở từ Tatoeba, chạy `npm run import:listening`. Lệnh lấy câu tiếng Anh, chỉ giữ câu và audio có giấy phép CC0/CC BY phù hợp, tải các audio được chọn vào `public/audio/` và ghi tác giả/giấy phép vào `open-listening.mjs`. Bài nghe xuất hiện trong mục **Luyện đề**; học viên đăng nhập để nộp bài và lưu lịch sử. API có thể trả về số ví dụ khác nhau theo thời điểm. Xem [Tatoeba API](https://api.tatoeba.org/) và [điều khoản dùng dữ liệu](https://tatoeba.org/en/terms_of_use).

Chạy `npm test` để kiểm tra các luồng tài khoản, quyền, điểm danh, bài học, luyện tập và đổi quà. `npm run build` tạo Worker ESM trong `dist/server/index.js`. Bản Worker cần binding D1 tên `DB`, migration trong `drizzle/` và biến bí mật `RUBY_SETUP_CODE` để thiết lập giáo viên. Với máy chủ Internet, cần cấu hình HTTPS, giới hạn thử đăng nhập, sao lưu và chính sách bảo vệ dữ liệu học sinh trước khi đưa vào sử dụng thực tế.

Chạy `npm run test:supabase` để kiểm tra bộ kết nối với dịch vụ mô phỏng. SQL Supabase nằm trong `supabase/migrations/`. Bản nháp đáp án được lưu trên thiết bị cho đến khi máy chủ xác nhận nộp bài.

Trên Sites riêng tư, có thể bật `RUBY_SITE_BOOTSTRAP=true` để chủ Site đã đăng nhập thiết lập tài khoản giáo viên đầu tiên. Sau khi tạo tài khoản, mục thiết lập sẽ tự ẩn.

Nội dung luyện tập là câu hỏi mẫu tự soạn. Thông tin thể lệ liên kết đến Cambridge English để giáo viên xem bản chính thức mới nhất.
