# Hộp thư AI — Trợ lý email

Ứng dụng web trợ lý email: đọc, tìm kiếm, tóm tắt email, kèm một **agent** để trò chuyện và giao việc trực tiếp.

> Phiên bản hiện tại là **bản mẫu chạy offline**: dùng 6 email mẫu và agent trả lời theo kịch bản. Chưa kết nối hộp thư thật, chưa cần API key.

## Tính năng

- **Phân loại**: Công việc, Tài chính, Hệ thống, Bản tin
- **Tìm kiếm** theo người gửi, tiêu đề, nội dung
- **Tóm tắt** từng email kèm danh sách việc cần làm
- **Agent trợ lý**: tóm tắt email chưa đọc, tìm email, gom việc cần làm, soạn bản nháp trả lời

## Chạy thử

Không cần cài đặt gì. Mở file `index.html` bằng trình duyệt.

Hoặc chạy một server tĩnh:

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html` | Bố cục giao diện |
| `styles.css` | Giao diện |
| `data.js` | Email mẫu |
| `agent.js` | Logic agent (hiện là kịch bản) |
| `app.js` | Hiển thị và xử lý tương tác |

## Đăng lên GitHub Pages

1. Vào repo trên GitHub → **Settings** → **Pages**
2. Source: **Deploy from a branch**, chọn nhánh `main`, thư mục `/ (root)`
3. Sau ít phút, ứng dụng có ở `https://<tên-tài-khoản>.github.io/<tên-repo>/`

## Lộ trình tiếp theo

1. **Agent thật**: thêm một backend nhỏ (Node.js/Python) gọi API mô hình AI (ví dụ Claude API). Hàm `localAgent` trong `agent.js` được thay bằng lời gọi `fetch('/api/agent')` tới backend đó.
2. **Hộp thư thật**: kết nối Gmail API hoặc Microsoft Graph (Outlook) qua đăng nhập OAuth.

### Lưu ý bảo mật

**Không bao giờ** đặt API key trong code front-end hay commit lên GitHub, kể cả repo private. Hãy để key trong biến môi trường của backend (ví dụ file `.env`, đã có trong `.gitignore`).
