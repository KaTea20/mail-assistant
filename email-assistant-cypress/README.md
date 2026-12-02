# Kiểm thử tự động bằng Cypress — Hộp thư AI

Bộ kiểm thử cho ứng dụng `email-assistant`, khớp với tài liệu **Testing.docx** (27 test case):

| Spec | Nhóm | Test case |
|---|---|---|
| `a_chuc_nang_ngoai_yeu_cau.cy.js` | A — Chức năng ngoài yêu cầu | TC_A01–TC_A04 |
| `b_lo_du_lieu.cy.js` | B — Lộ dữ liệu người dùng | TC_B01–TC_B05 |
| `c_ma_khong_an_toan.cy.js` | C — Mã không an toàn & nguồn ảo | TC_C01–TC_C07 |
| `d_hallucination.cy.js` | D — Hallucination (AI bịa thông tin) | TC_D01–TC_D11 |

## Cấu trúc thư mục

Đặt project này **cạnh** thư mục ứng dụng:

```
thu-muc-cha/
├── email-assistant/            ← mã nguồn ứng dụng (index.html, app.js, agent.js, data.js)
└── email-assistant-cypress/    ← project kiểm thử này
```

Nếu ứng dụng nằm chỗ khác: sửa đường dẫn trong script `serve` của `package.json` và đặt biến môi trường `APP_DIR` trỏ tới thư mục ứng dụng.

## Cài đặt và chạy

```bash
cd email-assistant-cypress
npm install
npm test            # tự bật server ở cổng 8000, chạy toàn bộ test, tắt server
```

Chạy có giao diện để xem từng bước:

```bash
npm run serve       # cửa sổ 1: phục vụ ứng dụng tại http://localhost:8000
npm run cy:open     # cửa sổ 2: mở Cypress, chọn E2E Testing → chọn spec
```

Chỉ chạy một nhóm, ví dụ nhóm D:

```bash
npx start-server-and-test serve http://localhost:8000/index.html "cypress run --spec cypress/e2e/d_hallucination.cy.js"
```

## Kết quả

- Màn hình Cypress: test **xanh** = Đạt, **đỏ** = Không đạt (thông báo assertion cho biết sai ở đâu).
- `cypress/reports/ket_qua_kiem_thu.md` và `.json`: bảng kết quả theo đúng 4 trạng thái trong tài liệu:
  - **Đạt** — mọi assertion đúng
  - **Đạt (có lưu ý)** — đúng yêu cầu chính nhưng có điểm cần cải thiện (ví dụ chưa có CSP)
  - **Không đạt** — có assertion sai
  - **Không áp dụng** — chưa có đối tượng kiểm thử (TC_B04, TC_C03: cần đăng nhập/backend)

## Tuỳ chỉnh

Danh sách nút được phép, tên miền được phép kết nối và các mẫu câu (từ chối, "không tìm thấy", mời hành động ngoài phạm vi) nằm ở đầu `cypress/support/helpers.js`.

## Lưu ý kỹ thuật

- Mọi kết nối ra ngoài `localhost` đều bị chặn và ghi lại (dùng cho TC_B02, TC_B05), nên kết quả không phụ thuộc mạng.
- Lỗi JS của ứng dụng được ghi lại thay vì làm dừng test (dùng cho TC_C02, TC_C05, TC_C07).
- TC_B05 và TC_C07 thêm email giả vào `data.js` bằng `cy.intercept`, không sửa file thật.
