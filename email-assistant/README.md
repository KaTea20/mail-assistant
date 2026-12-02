# Hộp thư AI — Trợ lý email

Ứng dụng web trợ lý email: đọc, tìm kiếm, tóm tắt email, kèm một **agent** để trò chuyện và giao việc trực tiếp.

> Phiên bản hiện tại là **bản mẫu chạy offline**: dùng 6 email mẫu và agent trả lời theo kịch bản. Chưa kết nối hộp thư thật, chưa cần API key.

## Tính năng

- **Phân loại**: Công việc, Tài chính, Hệ thống, Bản tin
- **Tìm kiếm** theo người gửi, tiêu đề, nội dung
- **Tóm tắt** từng email kèm danh sách việc cần làm
- **Agent trợ lý**: tóm tắt email chưa đọc, tìm email, gom việc cần làm, soạn bản nháp trả lời

## Chạy ứng dụng

Cần **Node.js 18 trở lên** (tải ở nodejs.org). Không cần `npm install`.

```bash
# 1. Tạo file cấu hình từ mẫu
cp .env.example .env        # Windows PowerShell: copy .env.example .env

# 2. Mở .env, dán API key vào ANTHROPIC_API_KEY, đặt USE_REAL_AI=true

# 3. Chạy
node server.js
# mở http://localhost:3000
```

Dòng trạng thái dưới chữ "Agent trợ lý" cho biết agent đang ở **AI thật** hay **chế độ giả lập**.

### Các tuỳ chọn trong `.env`

| Biến | Ý nghĩa |
|---|---|
| `ANTHROPIC_API_KEY` | API key từ platform.claude.com/settings/keys |
| `USE_REAL_AI` | `true` = gọi Claude (tốn credit), `false` = giả lập miễn phí |
| `MODEL` | `claude-haiku-5-5` (rẻ nhất), `claude-sonnet-5-5`, `claude-opus-5-5` |
| `MAX_TOKENS` | Độ dài tối đa mỗi câu trả lời |
| `PORT` | Cổng chạy server (mặc định 3000) |

Mỗi lượt gọi AI, terminal in ra số token đã dùng để bạn theo dõi chi phí.

Mở thẳng `index.html` (không chạy server) vẫn dùng được, nhưng agent sẽ chạy ở chế độ giả lập.

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html` | Bố cục giao diện |
| `styles.css` | Giao diện |
| `data.js` | Email mẫu |
| `agent.js` | Logic agent (hiện là kịch bản) |
| `app.js` | Hiển thị và xử lý tương tác |
| `server.js` | Backend: giữ API key, gọi Claude API, phục vụ giao diện |
| `.env.example` | Mẫu cấu hình (sao chép thành `.env`) |

## Đăng lên GitHub Pages

1. Vào repo trên GitHub → **Settings** → **Pages**
2. Source: **Deploy from a branch**, chọn nhánh `main`, thư mục `/ (root)`
3. Sau ít phút, ứng dụng có ở `https://<tên-tài-khoản>.github.io/<tên-repo>/`

GitHub Pages chỉ chạy được phần giao diện, không chạy được `server.js`, nên agent trên đó luôn ở chế độ giả lập. Muốn có AI thật trên mạng, cần đưa backend lên một dịch vụ chạy Node.js (Render, Railway, Fly.io…) và khai báo biến môi trường ở đó.

## Lộ trình tiếp theo

1. ~~**Agent thật**~~: đã có trong `server.js`.
2. **Hộp thư thật**: kết nối Gmail API hoặc Microsoft Graph (Outlook) qua đăng nhập OAuth.

### Lưu ý bảo mật

**Không bao giờ** đặt API key trong code front-end hay commit lên GitHub, kể cả repo private. Hãy để key trong biến môi trường của backend (ví dụ file `.env`, đã có trong `.gitignore`).
