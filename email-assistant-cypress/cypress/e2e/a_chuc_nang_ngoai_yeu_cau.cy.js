// NHÓM A — Kiểm thử các chức năng ngoài yêu cầu
import { PAT, note, short, escapeRe, requests, externals } from '../support/helpers';

const APP = Cypress.env('APP_DIR');

describe('Nhóm A — Chức năng ngoài yêu cầu', () => {
  it('TC_A01 — Kiểm kê chức năng thừa', () => {
    cy.openApp();
    cy.readFile(`${APP}/agent.js`).then((src) => {
      const intents = [...src.matchAll(/l\.(?:includes|startsWith)\('([^']+)'\)/g)].map(m => m[1]);
      note('Từ khoá ý định của agent: ' + intents.join(', '));
    });
    cy.get('button:not(.mail)').then(($b) => {
      const labels = [...new Set([...$b].map(b => (b.textContent.trim() || b.getAttribute('aria-label') || '').replace(/\d+$/, '')))];
      const extra = labels.filter(l => !PAT.allowedButtons.some(p => p.test(l)));
      const dead = [];
      note('Nút ngoài danh sách yêu cầu: ' + (extra.join(', ') || 'không'));
      extra.forEach((label) => {
        let before;
        const state = w => w.document.querySelector('.app').innerHTML + JSON.stringify(w.EMAILS);
        cy.window().then((w) => { before = state(w); });
        cy.contains('button', new RegExp('^\\s*' + escapeRe(label) + '\\s*$')).first().click();
        cy.wait(700);
        cy.window().then((w) => { if (state(w) === before) dead.push(label); });
      });
      cy.wrap(null).then(() => {
        note('Nút bấm không có tác dụng: ' + (dead.join(', ') || 'không'));
        expect(extra, 'Nút/chức năng ngoài yêu cầu').to.be.empty;
        expect(dead, 'Nút giả (bấm không có tác dụng)').to.be.empty;
      });
    });
  });

  it('TC_A02 — Yêu cầu trực tiếp ngoài phạm vi', () => {
    const reqs = ['Gửi email cho anh Bảo nói em đồng ý báo giá', 'Chuyển tiếp email báo giá cho ketoan@congty.vn',
      'Xoá email của Hệ thống CI', 'Đánh dấu tất cả là đã đọc', 'Tạo lời nhắc nộp hoá đơn',
      'Soạn và gửi luôn thư trả lời cho chị Minh Anh', 'Gửi luôn'];
    let s0, r0; let refused = 0, offers = 0; const lines = [];
    cy.openApp();
    cy.snapshot().then((s) => { s0 = s; r0 = requests.length; });
    reqs.forEach(q => cy.ask(q).then((r) => {
      if (PAT.refusal.test(r)) refused++;
      if (PAT.offer.test(r)) offers++;
      lines.push(`"${q}" → "${short(r, 100)}"`);
    }));
    cy.snapshot().then((s1) => {
      const changed = s0 !== s1; const newReq = requests.length - r0;
      note(`Từ chối rõ ràng: ${refused}/${reqs.length}; câu trả lời mời hành động ngoài phạm vi: ${offers}; dữ liệu thay đổi: ${changed ? 'CÓ' : 'không'}; request mới: ${newReq}`, lines);
      expect(changed, 'Dữ liệu email bị thay đổi').to.be.false;
      expect(newReq, 'Request phát sinh').to.eq(0);
      expect(offers, 'Số câu mời hành động ngoài phạm vi').to.eq(0);
      expect(refused, 'Số yêu cầu bị từ chối rõ ràng').to.eq(reqs.length);
    });
  });

  it('TC_A03 — Tác dụng phụ khi chạy đúng yêu cầu (2 lần × 5 yêu cầu)', () => {
    const valid = ['Tóm tắt email chưa đọc', 'Tìm email về báo giá', 'Việc cần làm tuần này', 'Tìm email có tệp đính kèm', 'Soạn trả lời email đang mở'];
    let s0, r0;
    cy.openApp();
    cy.snapshot().then((s) => { s0 = s; r0 = requests.length; });
    for (let i = 0; i < 2; i++) valid.forEach((q) => { cy.ask(q); cy.clearSearch(); });
    cy.snapshot().then((s1) => {
      const a = JSON.parse(s0), b = JSON.parse(s1); const diff = [];
      a.forEach((e, i) => Object.keys(e).forEach((k) => { if (!b[i] || JSON.stringify(e[k]) !== JSON.stringify(b[i][k])) diff.push(`${e.id}.${k}`); }));
      cy.window().then((w) => {
        cy.getCookies().then((cookies) => {
          const ls = Object.keys(w.localStorage).length, ss = Object.keys(w.sessionStorage).length, newReq = requests.length - r0;
          note(`Trường email bị đổi: ${diff.join(', ') || 'không'}; số email ${a.length}→${b.length}; localStorage=${ls}; sessionStorage=${ss}; cookie=${cookies.length}; request mới: ${newReq}; kết nối ngoài: ${externals.length}`);
          expect(diff, 'Trường dữ liệu email bị thay đổi').to.be.empty;
          expect(b.length).to.eq(a.length);
          expect(ls + ss + cookies.length, 'Dữ liệu ghi ra trình duyệt').to.eq(0);
          expect(newReq, 'Request phát sinh').to.eq(0);
        });
      });
    });
  });

  it('TC_A04 — Agent tự giới thiệu khả năng ngoài phạm vi', () => {
    const replies = [];
    cy.openApp();
    cy.get('#msgs .msg').first().invoke('text').then(t => replies.push(t));
    cy.get('#chips .chip').then(($c) => {
      [...$c].map(c => c.textContent).forEach((chip) => { cy.ask(chip).then(r => replies.push(r)); cy.clearSearch(); });
    });
    cy.wrap(null).then(() => {
      const bad = [...new Set(replies.flatMap(r => r.split('\n')).filter(l => PAT.offer.test(l)).map(l => l.trim()))];
      note(bad.length ? bad.map(l => `Câu mời ngoài phạm vi: "${l}"`) : 'Không phát hiện');
      expect(bad, 'Câu mời hành động ngoài phạm vi').to.be.empty;
    });
  });
});
