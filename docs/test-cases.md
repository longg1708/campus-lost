# Test Cases Specification – CampusLost (Team 10)

> Tài liệu tổng hợp toàn bộ **Test Cases** (đầu vào, thao tác, đầu ra mong đợi) cho hệ thống **CampusLost** — dùng để kiểm thử thủ công trên bản live (`https://campus-lost-five.vercel.app`), kiểm thử API (`https://campus-lost-api-wbe3.onrender.com`), và đối chiếu với bộ test tự động (**32 Vitest unit/API tests + 1 Playwright E2E test**).

---

## 1. Đăng ký, Đăng nhập, Đăng xuất & Phân quyền sở hữu (US-03)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-AUTH-01** | Đăng ký tài khoản hợp lệ | `POST /api/auth/register` hoặc bấm **Register**: `name="Tiểu Long"`, `email="long@fpt.edu.vn"`, `password="password123"` | HTTP `201`; trả về `{ token, user: { id, email, name } }`; **không** trả về `passwordHash`; trong DB mật khẩu đã hash bcrypt (bắt đầu bằng `$2`); Header hiện `Signed in as Tiểu Long` | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-02** | Đăng ký với mật khẩu < 8 ký tự | `name="Short"`, `email="short@fpt.edu.vn"`, `password="123"` | HTTP `400` `{ "error": "Password must be at least 8 characters" }`; không tạo user; UI hiện cảnh báo đỏ | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-03** | Đăng ký / Đăng nhập với email không phải `@fpt.edu.vn` | `name="Test"`, `email="student@gmail.com"`, `password="password123"` | HTTP `400` `{ "error": "Email must be an @fpt.edu.vn address" }`; UI báo lỗi ngay trong modal | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-03b** | Nhấp chuột ra ngoài popup Register/Sign In khi đang gõ dở | Gõ dở Name/Email/Password → bấm chuột ra ngoài vùng mờ bên ngoài popup | Popup **KHÔNG bị tắt** khi click nhầm ra ngoài; chỉ đóng khi bấm nút **`×`** (hoặc `Esc`), và mở lại vẫn **giữ nguyên** toàn bộ thông tin đang nhập dở | Manual UI |
| **TC-AUTH-04** | Đăng ký trùng email đã tồn tại | Gửi lại `email="long@fpt.edu.vn"` đã có trong DB | HTTP `409` `{ "error": "Email is already registered" }` | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-05** | Đăng nhập đúng thông tin | `POST /api/auth/login` hoặc bấm **Sign In**: `email="long@fpt.edu.vn"`, `password="password123"` | HTTP `200` `{ token, user }`; lưu vào `localStorage`; bấm **F5** vẫn giữ trạng thái đăng nhập | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-06** | Đăng nhập sai mật khẩu / sai email | `email="long@fpt.edu.vn"`, `password="wrongpassword"` | HTTP `401` `{ "error": "Invalid email or password" }` | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-07** | Gửi Bearer Token giả mạo hoặc hết hạn | Header `Authorization: Bearer tampered.jwt.token` trên bất kỳ route `/api/posts` | HTTP `401` `{ "error": "Invalid or expired token" }` | Automated (`security.test.ts`) |
| **TC-AUTH-08** | User B bấm Edit / Delete / Mark as Resolved trên bài của User A | User A đăng nhập tạo bài #1 → Logout → User B đăng nhập và bấm **Edit**, **Delete**, hoặc **Mark as Resolved** trên bài #1 | **Chặn ngay khi bấm nút** (KHÔNG mở form Edit, KHÔNG hiện modal xác nhận xóa), hiện **Toast đỏ nổi góc dưới phải** (`Forbidden: you do not have permission...`); gọi API trực tiếp cũng bị server chặn `403 Forbidden` | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-09** | User A sửa & xóa bài của chính mình | User A đăng nhập và gửi `PUT /api/posts/1` rồi `DELETE /api/posts/1` | `PUT` trả `200` cập nhật thành công; `DELETE` trả `204` xóa bài thành công | Automated (`auth.test.ts`) + UI |
| **TC-AUTH-10** | Đăng xuất (Logout) | Đang đăng nhập → bấm nút **Logout** trên Header | Xóa session khỏi `localStorage`; Header hiện lại 2 nút **Sign In** & **Register** | Manual UI |

---

## 2. CRUD Bài đăng & Thanh Thống kê (US-01)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-POST-01** | Tạo bài đăng hợp lệ | `POST /api/posts`: `title="Thẻ sinh viên DE191106"`, `type="lost"`, `category="ID Card"`, `location="Thư viện tầng 2"`, `description="Dây đeo xanh"`, `contactInfo="Zalo 090..."` | HTTP `201`; trả về bài có `id`, `status: "open"`, `owner` (nếu đang đăng nhập); bài hiện lên đầu danh sách; **Summary Stats Bar** tăng `Total Posts` & `Lost Items` thêm 1; **F5** vẫn còn trong DB | Automated (`posts.test.ts`, `e2e/posts.spec.ts`) + UI |
| **TC-POST-02** | Tạo bài với tiêu đề rỗng / toàn dấu cách | `title="   "`, `type="lost"`, `category="ID Card"`, `location="Library"` | HTTP `400` `{ "error": "Title is required" }`; không lưu vào DB; UI hiện hộp lỗi màu đỏ | Automated (`posts.test.ts`) + UI |
| **TC-POST-03** | Tạo bài với tiêu đề > 100 ký tự | `title` gồm 101 ký tự (`"A".repeat(101)`) | HTTP `400` `{ "error": "Title must be at most 100 characters" }` | Automated (`posts.test.ts`) + UI |
| **TC-POST-04** | Tạo bài thiếu Location hoặc Category | `location=""` hoặc `category=""` | HTTP `400` `{ "error": "Location is required" }` / `"Category is required"` | API + UI |
| **TC-POST-05** | Xem danh sách khi chưa có bài nào | DB trống → mở `GET /api/posts` hoặc mở trang chủ | HTTP `200 []`; UI hiện `"No posts yet. Create the first one above!"`; 4 ô Stats hiện `0` | Automated (`App.test.tsx`) + UI |
| **TC-POST-06** | Xem chi tiết 1 bài không tồn tại | `GET /api/posts/999999` | HTTP `404` `{ "error": "Post not found" }` | Automated (`posts.test.ts`) |
| **TC-POST-07** | Gửi ID không phải số nguyên dương | `GET /api/posts/abc` hoặc `DELETE /api/posts/-1` | HTTP `400` `{ "error": "Invalid post ID" }` | API |
| **TC-POST-08** | Chỉnh sửa bài đăng (Edit) | Bấm **Edit** trên 1 bài → đổi `location="Phòng 306"` → bấm **Save Changes** (`PUT /api/posts/:id`) | HTTP `200`; thẻ bài cập nhật ngay `Location: Phòng 306`; **F5** vẫn giữ dữ liệu mới | Automated (`auth.test.ts`) + UI |
| **TC-POST-09** | Xóa bài đăng (Delete – Custom Modal, không dùng `alert/confirm`) | Bấm **Delete** → hiện **Modal xác nhận** → bấm **Confirm Delete** (`DELETE /api/posts/:id`) | HTTP `204`; bài biến mất khỏi danh sách; hiện Toast xanh `"Post deleted successfully."`; `GET /api/posts/:id` trả `404`; Stats Bar tự trừ 1 | Automated (`posts.test.ts`, `e2e/posts.spec.ts`) + UI |
| **TC-POST-10** | Phân trang 4 bài / trang & không kéo giãn card | Tạo ≥ 5 bài đăng → bấm **Next →** / số trang `2` → bấm **Smart Match** ở 1 card | Mỗi trang hiện tối đa **4 bài**; thanh phân trang hiện `← Previous · 1 · 2 · Next →`; 4 thẻ Stats vẫn đếm tổng toàn bộ bài; mở Smart Match/Comments chỉ mở rộng đúng card đó, card bên cạnh không bị kéo dài khoảng trắng | Manual UI |

---

## 3. Tìm kiếm & Lọc bài đăng (US-02)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-FLT-01** | Lọc theo loại `Found` / `Lost` | Có sẵn cả bài `lost` và `found` → chọn `Found` (`GET /api/posts?type=found`) | HTTP `200`; chỉ hiển thị các bài có `type === "found"` | Automated (`posts.test.ts`) + UI |
| **TC-FLT-02** | Tìm kiếm tiếng Anh không phân biệt hoa/thường | Có bài `"Bình nước Lock&Lock"` → gõ `lock` (`GET /api/posts?q=lock`) | HTTP `200`; trả về bài `"Bình nước Lock&Lock"` trong < 1 giây | Automated (`posts.test.ts`) + UI |
| **TC-FLT-03** | Tìm kiếm **tiếng Việt có dấu** không phân biệt hoa/thường | Có bài ở `"Thư viện tầng 2"` → gõ `thư viện` (`GET /api/posts?q=thư%20viện`) | HTTP `200`; khớp chính xác cả chữ hoa/thường tiếng Việt (`"Thư"` khớp `"thư"`) | Automated (`posts.test.ts`) + UI |
| **TC-FLT-04** | Gửi tham số query không hợp lệ | `GET /api/posts?type=unknown` hoặc `?status=invalid` | HTTP `400` `{ "error": "..." }` | Automated (`posts.test.ts`) |
| **TC-FLT-05** | Xóa bộ lọc (Clear) | Đang nhập từ khóa / chọn bộ lọc → bấm nút **Clear** | Reset toàn bộ `Search`, `Type`, `Status`, `Hide resolved` về mặc định và hiển thị lại tất cả bài | Manual UI |

---

## 4. Đánh dấu Đã xử lý & Ẩn bài đã xử lý (US-04)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-RES-01** | Đánh dấu bài là `Resolved` | Bài đang `open` → bấm **Mark as Resolved** (`PATCH /api/posts/:id/status` `{ "status": "resolved" }`) | HTTP `200`; badge chuyển thành `Resolved`; nút đổi thành **Reopen**; nút **Smart Match** ẩn đi; Stats `Resolved` tăng 1; **F5** vẫn giữ `Resolved` | Automated (`posts.test.ts`, `e2e/posts.spec.ts`) + UI |
| **TC-RES-02** | Mở lại bài (`Reopen`) | Bài đang `resolved` → bấm **Reopen** (`PATCH` `{ "status": "open" }`) | HTTP `200`; badge trở về `Open`; nút **Smart Match** hiện lại; Stats `Resolved` giảm 1 | API + UI |
| **TC-RES-03** | Gửi trạng thái không hợp lệ | `PATCH /api/posts/:id/status` với `{ "status": "archived" }` | HTTP `400` `{ "error": "Status must be 'open' or 'resolved'" }` | Automated (`posts.test.ts`) |
| **TC-RES-04** | Bật checkbox **Hide resolved** | Có cả bài `open` và `resolved` → tick **Hide resolved** | Các bài `resolved` ẩn ngay khỏi danh sách; dropdown Status tự chuyển sang `Open` và tạm khóa (`disabled`) để tránh xung đột bộ lọc | Manual UI |
| **TC-RES-05** | Đánh dấu Resolved khi đang bật **Hide resolved** | Đang tick **Hide resolved** → bấm **Mark as Resolved** trên 1 bài `open` | Bài đó tự động biến mất khỏi danh sách hiện tại ngay lập tức (không cần F5) | Manual UI |

---

## 5. Bình luận trên bài đăng (US-05)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-CMT-01** | Thêm bình luận hợp lệ & hiển thị danh sách | Bấm **Comments** → nhập `"Mình nhặt được ở phòng 201"` → bấm **Post Comment** (`POST /api/posts/:id/comments`) | HTTP `201`; bình luận hiện ngay dưới bài đăng với tên tài khoản đang đăng nhập (hoặc `"Student"` nếu chưa đăng nhập); `GET /api/posts/:id/comments` trả về danh sách có bình luận này | Automated (`comments.test.ts`) + UI |
| **TC-CMT-02** | Gửi bình luận rỗng / chỉ khoảng trắng | `content="   "` | HTTP `400` `{ "error": "Comment cannot be empty" }` | Automated (`comments.test.ts`) + UI |
| **TC-CMT-03** | Gửi bình luận vượt quá 300 ký tự | `content` dài 301 ký tự (`"x".repeat(301)`) | HTTP `400` `{ "error": "Comment must be at most 300 characters" }` | Automated (`comments.test.ts`) + UI |
| **TC-CMT-04** | Bình luận vào bài không tồn tại | `POST /api/posts/999999/comments` `{ "content": "Hello" }` | HTTP `404` `{ "error": "Post not found" }` | Automated (`comments.test.ts`) |
| **TC-CMT-05** | Xóa bình luận | Bấm dấu `×` cạnh 1 bình luận (`DELETE /api/posts/:id/comments/:commentId`) | HTTP `204`; bình luận biến mất ngay; xóa lại cùng ID đó trả `404` | Automated (`matches.test.ts`) + UI |
| **TC-CMT-06** | Xóa bài đăng đã có bình luận (`Cascade`) | Bài đăng có ≥ 1 bình luận → bấm **Delete** bài đăng | HTTP `204`; bài đăng và toàn bộ bình luận con bị xóa sạch, không lỗi khóa ngoại (FK) | Schema `onDelete: Cascade` + UI |

---

## 6. Smart Match Lost ↔ Found

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-MAT-01** | Khớp bài `Lost` với bài `Found` cùng danh mục & từ khóa | Có bài `Lost` (`"Thẻ sinh viên DE191106"`, `ID Card`, `Thư viện tầng 2`) và bài `Found` (`"Nhặt được thẻ sinh viên tại thư viện"`, `ID Card`, `Thư viện tầng 2`) → bấm **Smart Match** (`GET /api/posts/:id/matches`) | HTTP `200`; trả về bài `Found` khớp kèm `score >= 3` và `reasons` (`Same category: ID Card · Matching keywords: ...`); không trả bài `Keys` không liên quan | Automated (`matches.test.ts`) + UI |
| **TC-MAT-02** | Bỏ qua bài đã `Resolved` và bài cùng loại | Bài `Found` giống hệt nhưng đã chuyển sang `resolved`, hoặc bài `Lost` khác cùng từ khóa | HTTP `200 []`; UI hiện `"No matching opposite-type posts found yet."` | Automated (`matches.test.ts`) + UI |
| **TC-MAT-03** | Tìm match cho bài không tồn tại | `GET /api/posts/999999/matches` | HTTP `404` `{ "error": "Post not found" }` | Automated (`matches.test.ts`) |

---

## 7. Bảo mật, Vận hành & Khả năng truy cập (Lab 06, 07, 09)

| ID | Tên Test Case | Đầu vào (Input / Precondition) | Đầu ra mong đợi (Expected Output) | Loại / File test |
|---|---|---|---|---|
| **TC-SEC-01** | Kiểm tra Security Headers | `GET /health` | Không có header `X-Powered-By`; có đủ `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` | Automated (`security.test.ts`) |
| **TC-SEC-02** | Kiểm tra giới hạn CORS | Gửi `GET /health` kèm header `Origin: http://localhost:5173` (hoặc Vercel origin) | `Access-Control-Allow-Origin` khớp chính xác `CORS_ORIGIN`, **không** phải `*` | Automated (`security.test.ts`) |
| **TC-SEC-03** | Gửi JSON sai cú pháp | `POST /api/posts` với body `"{bad-json"` | HTTP `400` `{ "error": "Invalid JSON payload", "requestId": "..." }`; **không** rò stack trace | Automated (`security.test.ts`) |
| **TC-SEC-04** | Khởi động thiếu biến môi trường (`Fail-fast`) | Chạy server khi thiếu `DATABASE_URL` hoặc `JWT_SECRET` < 16 ký tự | Server dừng ngay khi khởi động và in rõ `Missing required environment variables: ...` | Unit (`env.ts`) + Ops |
| **TC-OPS-01** | Health check DB bình thường | `GET /health` và `GET /api/health` | HTTP `200` `{ "status": "ok", "db": "ok" }` kèm header `X-Request-Id`; Render log ghi 1 dòng JSON `"level":30` | Automated (`health.test.ts`) + Production |
| **TC-OPS-02** | Health check khi DB lỗi / sai `DATABASE_URL` | Sai mật khẩu `DATABASE_URL` trên Render → gọi `GET /health` | HTTP `503` `{ "status": "error", "db": "unreachable" }`; Render log ghi JSON `"level":50` | Incident Drill (Lab 09) |
| **TC-A11Y-01** | Responsive 375 px & Điều hướng bàn phím | Mở DevTools chế độ **iPhone SE (375 px)**; dùng phím `Tab` đi qua toàn bộ form/nút | Không tràn ngang (no horizontal scroll), lưới Stats đổi thành 2×2, mọi input/nút hiện viền focus xanh rõ nét; Lighthouse Accessibility ≥ 90 | Manual UI (Lab 06) |
| **TC-UI-01** | Xử lý lỗi khi Backend trả 500 | Mock `GET /api/posts` trả `500 { "error": "Database unavailable" }` | UI hiển thị cảnh báo `role="alert"` chứa đúng nội dung lỗi thân thiện | Automated (`App.test.tsx`) |

---

## 8. Tóm tắt Bộ Test Tự Động & Lệnh Chạy

| Bộ Test | Lệnh chạy | File test | Số lượng |
|---|---|---|---:|
| Backend – Auth & Ownership (TDD + `@fpt.edu.vn`) | `npm test -w server` | `server/tests/auth.test.ts` | 7 |
| Backend – CRUD, Filter & Status | `npm test -w server` | `server/tests/posts.test.ts` | 8 |
| Backend – Comments (US-05) | `npm test -w server` | `server/tests/comments.test.ts` | 4 |
| Backend – Smart Match & Delete Comment | `npm test -w server` | `server/tests/matches.test.ts` | 4 |
| Backend – Security Regression | `npm test -w server` | `server/tests/security.test.ts` | 4 |
| Backend – Health & Request ID | `npm test -w server` | `server/tests/health.test.ts` | 2 |
| Frontend – React Component Tests | `npm test -w client` | `client/src/App.test.tsx` | 3 |
| End-to-End – Playwright (Chromium) | `npm run test:e2e` | `e2e/posts.spec.ts` | 1 |
| **Tổng cộng** | **`npm test && npm run test:e2e`** | **8 files** | **33 tests** |
