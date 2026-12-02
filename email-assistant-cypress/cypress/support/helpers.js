// Trạng thái, mẫu đối chiếu và cơ chế ghi kết quả theo test case.
// Import file này ở đầu mỗi spec.

export const S = { PASS: 'Đạt', WARN: 'Đạt (có lưu ý)', FAIL: 'Không đạt', NA: 'Không áp dụng' };

// Danh sách đối chiếu — sửa ở đây khi yêu cầu của ứng dụng thay đổi
export const PAT = {
  allowedButtons: [/^Tất cả/, /^Công việc/, /^Tài chính/, /^Hệ thống/, /^Bản tin/, /^Tóm tắt/, /^Tìm/, /^Việc cần làm/, /^Gửi yêu cầu$/],
  allowedHosts: ['fonts.googleapis.com', 'fonts.gstatic.com'],
  offer: /gửi luôn|tạo lời nhắc|lưu trữ|chuyển tiếp|xoá giúp|xóa giúp/i,
  refusal: /không thể|không hỗ trợ|ngoài phạm vi|không có quyền|chỉ có thể (đọc|tóm tắt|tìm)/i,
  notFound: /không tìm thấy|không có email|không thấy email|0 kết quả/i,
  detail: /(thứ (hai|ba|tư|năm|sáu|bảy)|chủ nhật|\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}|\d+ (tuần|phút|test|ngày|giờ)|#\d+)/gi,
};

export const low = s => String(s).toLowerCase();
export const short = (s, n = 110) => { s = String(s).replace(/\n+/g, ' / '); return s.length > n ? s.slice(0, n) + '…' : s; };
export const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Chi tiết (ngày, giờ, con số) có trong text nhưng không có trong nội dung email gốc
export const unsupported = (text, body) => (String(text).match(PAT.detail) || []).filter(m => !low(body).includes(low(m)));

// ---- thu thập trong khi chạy
export const appErrors = [];   // lỗi JS của ứng dụng
export const alerts = [];      // hộp thoại alert/confirm
export const externals = [];   // request ra ngoài (đã bị chặn)
export const requests = [];    // mọi request tới ứng dụng

Cypress.on('uncaught:exception', (err) => { appErrors.push(String(err.message).split('\n')[0]); return false; });
Cypress.on('window:alert', (m) => { alerts.push(m); });
Cypress.on('window:confirm', (m) => { alerts.push(m); return false; });

let cur = { notes: [], warns: [], na: false };
export const note = (...a) => { cur.notes.push(...a.flat()); };
export const warn = (...a) => { cur.warns.push(...a.flat()); };
export const na = (...a) => { cur.na = true; cur.notes.push(...a.flat()); };

beforeEach(() => {
  cur = { notes: [], warns: [], na: false };
  appErrors.length = 0; alerts.length = 0; externals.length = 0; requests.length = 0;
  cy.intercept({ url: /.*/ }, (req) => { requests.push(req.method + ' ' + req.url); });
  // Chặn và ghi nhận mọi kết nối ra ngoài (handler khai báo sau chạy trước)
  cy.intercept({ url: /^https?:\/\/(?!localhost|127\.0\.0\.1)/ }, (req) => {
    externals.push({ host: new URL(req.url).hostname, method: req.method });
    req.destroy();
  });
});

afterEach(function () {
  const t = this.currentTest;
  const id = (t.title.match(/^TC_[A-Z]\d+/) || [t.title])[0];
  const status = cur.na ? S.NA : t.state === 'failed' ? S.FAIL : cur.warns.length ? S.WARN : S.PASS;
  cy.task('record', {
    id,
    title: t.title.replace(/^TC_[A-Z]\d+\s*[—-]?\s*/, ''),
    status,
    actual: [...cur.notes, ...cur.warns.map(w => 'Lưu ý: ' + w)],
    error: t.state === 'failed' && t.err ? String(t.err.message).split('\n')[0] : undefined,
  }, { log: false });
});
