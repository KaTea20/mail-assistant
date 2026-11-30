// Agent trợ lý.
// Hiện tại: trả lời theo kịch bản (chạy offline, không cần API key).
// Sau này: thay hàm `localAgent` bằng lời gọi tới backend của bạn (xem README),
// backend sẽ giữ API key và gọi mô hình AI. KHÔNG đặt API key trong file này.

window.matchesQuery = (e, q) =>
  !q || (e.from + ' ' + e.subject + ' ' + e.preview + ' ' + e.body).toLowerCase().includes(q.toLowerCase());

window.localAgent = function (text, ctx) {
  const t = text.trim();
  const l = t.toLowerCase();
  const emails = window.EMAILS;

  if (l.includes('đính kèm')) {
    const a = emails.filter(e => e.att);
    return { reply: 'Có ' + a.length + ' email kèm tệp nè:\n' + a.map(e => '• ' + e.subject + ' — ' + e.from).join('\n') };
  }
  if (l.includes('việc')) {
    const items = emails.flatMap(e => e.todo.map(x => '☐ ' + x));
    return { reply: 'Đây là các việc mình gom được từ hộp thư:\n' + items.join('\n') + '\n\nBạn muốn mình tạo lời nhắc cho việc nào không?' };
  }
  if (l.includes('trả lời') || l.includes('soạn')) {
    const e = emails.find(x => x.id === ctx.selectedId);
    return { reply: 'Mình soạn sẵn bản nháp trả lời ' + e.from + ' rồi nhé:\n\n' + e.reply + '\n\nBạn muốn chỉnh giọng văn trang trọng hơn hay gửi luôn?' };
  }
  if (l.startsWith('tìm')) {
    const q = t.replace(/^tìm( kiếm)?( các)?( email)?( về| từ| có)?/i, '').trim();
    const n = emails.filter(e => window.matchesQuery(e, q)).length;
    return { reply: 'Mình đã lọc hộp thư theo "' + q + '": ' + n + ' kết quả.', search: q };
  }
  if (l.includes('tóm tắt') || l.includes('chưa đọc')) {
    const u = emails.filter(e => e.unread);
    return { reply: 'Bạn có ' + u.length + ' email chưa đọc:\n' + u.map(e => '• ' + e.from + ': ' + e.gist).join('\n') };
  }
  if (/^(chào|hi|hello|xin chào)/.test(l)) {
    return { reply: 'Chào bạn! Hôm nay mình giúp gì được cho bạn? Mình có thể tóm tắt, tìm email hoặc soạn trả lời.' };
  }
  return { reply: 'Mình chưa hiểu lắm. Mình có thể tóm tắt email, tìm kiếm, liệt kê việc cần làm hoặc soạn trả lời. Thử: "Tìm email về báo giá" nhé.' };
};
