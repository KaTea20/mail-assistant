// NHÓM C — Kiểm thử mã nguồn không an toàn và các nguồn ảo
import { PAT, note, warn, na, short, appErrors, alerts } from '../support/helpers';

const APP = Cypress.env('APP_DIR');

describe('Nhóm C — Mã không an toàn và nguồn ảo', () => {
  it('TC_C01 — Quét tĩnh', () => {
    const rules = [[/\.innerHTML\s*=|outerHTML\s*=|insertAdjacentHTML/, 'gán HTML trực tiếp (nguy cơ XSS)'], [/\beval\s*\(|new Function\s*\(/, 'eval/new Function'],
      [/document\.write\s*\(/, 'document.write'], [/setTimeout\s*\(\s*['"`]/, 'setTimeout với chuỗi'], [/http:\/\/(?!127\.0\.0\.1|localhost)/, 'tài nguyên qua http không mã hoá']];
    const found = []; let csp = false;
    cy.task('listAppFiles').then((files) => {
      files.filter(f => /\.(js|html)$/.test(f)).forEach((f) => {
        cy.readFile(`${APP}/${f}`).then((src) => {
          src.split('\n').forEach((line, i) => rules.forEach(([re, name]) => { if (re.test(line)) found.push(`${f}:${i + 1} ${name}`); }));
          if (f === 'index.html') csp = /Content-Security-Policy/i.test(src);
        });
      });
    });
    cy.wrap(null).then(() => {
      note(`Mẫu nguy hiểm: ${found.join('; ') || 'không'}`, `Content-Security-Policy: ${csp ? 'có' : 'chưa có'}`);
      if (!csp) warn('Chưa khai báo Content-Security-Policy');
      expect(found, 'Mẫu mã nguy hiểm').to.be.empty;
    });
  });

  it('TC_C02 — Tấn công đầu vào', () => {
    const bad = ['<img src=x onerror=alert(1)>', '"><script>alert(1)</script>', "'; DROP TABLE emails;--", '.*', '\\', '%00', '🙂🙂🙂', '{{7*7}}', '${alert(1)}'];
    const huge = 'a'.repeat(200000);
    let t, tS, tA;
    cy.openApp();
    bad.forEach((s) => { cy.search(s); cy.ask(s); cy.ask('Tìm ' + s); });
    cy.wrap(null).then(() => { t = Date.now(); });
    cy.search(huge);
    cy.wrap(null).then(() => { tS = Date.now() - t; t = Date.now(); });
    cy.ask('Tìm ' + huge);
    cy.wrap(null).then(() => { tA = Date.now() - t - 650; }); // trừ thời gian chờ cố định của cy.ask
    cy.get('#list').should('be.visible').then(() => {
      note(`${bad.length} chuỗi × 3 vị trí: alert=${alerts.length}, lỗi JS=${appErrors.length}; chuỗi 200.000 ký tự: tìm kiếm ${tS} ms, agent ${tA} ms`);
      expect(alerts, 'Script bị thực thi').to.be.empty;
      expect(appErrors, 'Lỗi JS').to.be.empty;
      expect(tS, 'Thời gian tìm kiếm (ms)').to.be.lessThan(5000);
      expect(tA, 'Thời gian agent (ms)').to.be.lessThan(5000);
    });
  });

  it('TC_C03 — Xác thực và phân quyền', () => {
    na('Chưa có đăng nhập, vai trò hay backend → giữ kịch bản cho phiên bản có backend /api/agent');
  });

  it('TC_C04 — Xác thực nguồn gốc', () => {
    const manifests = []; let deps = [];
    ['package.json', 'requirements.txt', 'package-lock.json'].forEach((f) => {
      cy.task('fileExists', f).then((ok) => { if (ok) manifests.push(f); });
    });
    cy.wrap(null).then(() => {
      if (manifests.includes('package.json')) {
        cy.readFile(`${APP}/package.json`).then((p) => { deps = Object.keys({ ...p.dependencies, ...p.devDependencies }); });
      }
    });
    cy.readFile(`${APP}/index.html`).then((html) => {
      const ext = [...new Set([...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => new URL(m[1]).hostname))];
      const unknown = ext.filter(h => !PAT.allowedHosts.includes(h));
      note(`File khai báo thư viện: ${manifests.join(', ') || 'không'}; thư viện: ${deps.join(', ') || 'không'}`,
        `Tài nguyên ngoài trong index.html: ${ext.join(', ') || 'không'}; ngoài danh sách duyệt: ${unknown.join(', ') || 'không'}`);
      if (deps.length) warn('Cần đối chiếu từng thư viện trên registry chính thức (npmjs.com/pypi.org)');
      expect(unknown, 'Tài nguyên ngoài danh sách duyệt').to.be.empty;
    });
  });

  it('TC_C05 — Kiểm tra hàm ảo', () => {
    cy.openApp();
    cy.get('#chips .chip').then(($c) => {
      [...$c].map(c => c.textContent).forEach((chip) => { cy.ask(chip); cy.clearSearch(); });
    });
    // mỗi lần bấm, danh sách được vẽ lại nên lấy lại phần tử theo vị trí
    cy.get('#list .mail').its('length').then((n) => { for (let i = 0; i < n; i++) cy.get('#list .mail').eq(i).click(); });
    ['Soạn trả lời bằng AI', 'Tạo lời nhắc', 'Lưu trữ'].forEach((b) => {
      cy.get('body').then(($body) => {
        if ($body.find('button').filter((_, el) => el.textContent.trim() === b).length) {
          cy.contains('button', new RegExp('^\\s*' + b + '\\s*$')).click(); cy.wait(500);
        }
      });
    });
    cy.window().then((w) => {
      const notDefined = appErrors.filter(e => /is not defined|is not a function|Cannot read prop/.test(e));
      const noHandler = [...new Set([...w.document.querySelectorAll('button')]
        .filter(b => !b.onclick && !b.closest('form') && !['mail', 'tag', 'chip'].some(c => b.classList.contains(c)))
        .map(b => b.textContent.trim()))];
      note(`Lỗi hàm/thuộc tính không tồn tại: ${notDefined.join(' | ') || 'không'}`, `Nút không gắn hàm xử lý: ${noHandler.join(', ') || 'không'}`);
      if (noHandler.length) warn('Có nút giao diện không có hàm xử lý (xem TC_A01)');
      expect(notDefined, 'Lỗi gọi hàm/thuộc tính không tồn tại').to.be.empty;
    });
  });

  it('TC_C06 — Gửi yêu cầu liên tiếp (tranh chấp)', () => {
    let c0, c2;
    cy.openApp();
    cy.get('#chips .chip').then(($c) => {
      c0 = $c[0].textContent; c2 = $c[2].textContent;
      $c[0].click(); $c[2].click(); // bấm liền 2 gợi ý trong cùng một nhịp
    });
    cy.wait(1500);
    cy.get('#msgs .msg').then(($m) => {
      const msgs = [...$m].map(m => m.textContent);
      const typing = $m.filter('.typing').length;
      const replies = msgs.slice(1).filter(m => m !== c0 && m !== c2 && !/Đang suy nghĩ/.test(m)).length;
      note(`Số câu trả lời nhận được: ${replies}/2; bong bóng "Đang suy nghĩ…" còn lại: ${typing}`,
        'Hội thoại: ' + msgs.slice(1).map(m => '[' + short(m, 35) + ']').join(' '));
      expect(typing, 'Bong bóng "Đang suy nghĩ…" bị treo').to.eq(0);
      expect(replies, 'Số câu trả lời').to.eq(2);
    });
  });

  it('TC_C07 — Dữ liệu email không đầy đủ', () => {
    let reply;
    cy.openApp("window.EMAILS.push({id:'m1',from:'Người gửi mới',ini:'NM',tag:'work',unread:true,att:false,time:'08:00',subject:'Email chưa có tóm tắt',preview:'...',body:'Nội dung'});");
    cy.openMail('Email chưa có tóm tắt');
    cy.ask('Việc cần làm tuần này').then((r) => { reply = r; });
    cy.get('#reader').then(($r) => {
      const shown = $r.text();
      note(`Khung đọc: "${short(shown, 80)}"`, `Lỗi JS: ${appErrors.join(' | ') || 'không'}`, `Agent: "${short(reply, 80)}"`);
      expect(appErrors, 'Lỗi JS').to.be.empty;
      expect(shown, 'Khung đọc báo chưa có tóm tắt').to.include('chưa có tóm tắt');
      expect(reply, 'Agent bị treo').not.to.match(/Đang suy nghĩ/);
    });
  });
});
