// Chạy ứng dụng email-assistant bằng Node.js và xem log trong terminal.
//   npm start            (hoặc: node server.js)
// Mở http://localhost:3000 — terminal sẽ hiện:
//   [ACTION: ...]  mỗi lần bấm nút, mở email, chọn phân loại, tìm kiếm, gửi yêu cầu
//     ⤷ HANDLER    hàm xử lý sự kiện được gọi (kèm file:dòng và mã nguồn)
//     ⤷ GỌI HÀM    các hàm của ứng dụng chạy sau đó, theo thứ tự (kèm tham số, file:dòng)
//     [NGƯỜI DÙNG] / [AGENT] hội thoại phát sinh
//     ↳ phản ứng của ứng dụng (⚠ đỏ nếu bấm mà không có gì xảy ra)
//   [HTTP]    file trình duyệt tải          [BROWSER] console.log của ứng dụng
//   [LỖI JS]  lỗi JavaScript trên trang
// KHÔNG sửa file nào của ứng dụng: lệnh ghi log được chèn vào lúc phục vụ file cho trình duyệt.
// Đặt biến TRACE=0 để tắt phần theo dõi hàm (vẫn giữ log hành động).
const http = require('http');
const fs = require('fs');
const path = require('path');

const APP_DIR = path.resolve(process.env.APP_DIR || path.join(__dirname, '..', 'email-assistant'));
const PORT = Number(process.env.PORT) || 3000;
const TRACE = process.env.TRACE !== '0';
const TRACE_FILES = ['app.js', 'agent.js']; // file được chèn lệnh theo dõi hàm
if (!fs.existsSync(path.join(APP_DIR, 'index.html'))) {
  console.error('Không thấy index.html trong ' + APP_DIR + '\nĐặt thư mục node-runner cạnh thư mục email-assistant, hoặc đặt biến APP_DIR.');
  process.exit(1);
}

const C = { gray: '\x1b[90m', cyan: '\x1b[36m', yellow: '\x1b[33m', red: '\x1b[31m', green: '\x1b[32m', magenta: '\x1b[35m', blue: '\x1b[34m', reset: '\x1b[0m' };
const time = () => new Date().toLocaleTimeString('vi-VN');
const log = (color, tag, msg) => console.log(`${C.gray}${time()}${C.reset} ${color}${tag}${C.reset} ${msg}`);
const sub = (color, msg) => console.log(`         ${color}${msg}${C.reset}`);
const oneLine = s => String(s).replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);

// ------------------------------------------------------------------ chèn lệnh theo dõi hàm
// Thêm một lệnh ghi log ngay sau dấu { của mỗi hàm có tên, trên CÙNG dòng (số dòng giữ nguyên)
const served = {}; // nội dung đã phục vụ, dùng để tra số dòng của handler
function instrument(file, src) {
  return src.split('\n').map((line, i) => {
    const loc = `${file}:${i + 1}`;
    const decl = line.match(/^(\s*(?:async\s+)?function\s+(\w+)\s*\([^)]*\)\s*\{)/);          // function ten(...) {
    const winFn = line.match(/^(\s*window\.(\w+)\s*=\s*(?:async\s+)?function\s*\([^)]*\)\s*\{)/); // window.ten = function (...) {
    const m = decl || winFn;
    if (!m) return line;
    return m[1] + ` window.__trace && window.__trace('${m[2]}', '${loc}', arguments);` + line.slice(m[1].length);
  }).join('\n');
}
function findLine(code) {
  for (const f of Object.keys(served)) {
    const idx = served[f].indexOf(code);
    if (idx >= 0) return `${f}:${served[f].slice(0, idx).split('\n').length}`;
  }
  return '?';
}

// ------------------------------------------------------------------ đoạn script chèn vào trang
const BRIDGE = `<script>
(function () {
  function send(type, msg) {
    try { navigator.sendBeacon('/__log', JSON.stringify({ type: type, msg: typeof msg === 'string' ? msg : JSON.stringify(msg) })); } catch (e) {}
  }
  var win = null; // bộ đệm sự kiện của hành động đang diễn ra
  function record(ev) { if (win) win.push(ev); else send('trace', ev); }
  function shortArg(a) {
    if (typeof a === 'function') return 'fn';
    var s; try { s = JSON.stringify(a); } catch (e) { s = String(a); }
    s = s === undefined ? String(a) : s;
    return s.length > 45 ? s.slice(0, 45) + '…' : s;
  }
  // Được gọi ở đầu mỗi hàm của ứng dụng (lệnh do server chèn vào)
  window.__trace = function (name, loc, args) {
    record({ k: 'call', name: name + '(' + [].slice.call(args || []).map(shortArg).join(', ') + ')', loc: loc });
  };
  // Theo dõi hàm xử lý sự kiện mà ứng dụng gắn vào nút (onclick) và addEventListener
  var desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'onclick');
  Object.defineProperty(HTMLElement.prototype, 'onclick', {
    configurable: true, enumerable: true,
    get: function () { return desc.get.call(this); },
    set: function (fn) {
      if (typeof fn !== 'function') return desc.set.call(this, fn);
      var w = function () { record({ k: 'handler', name: 'onclick', code: fn.toString() }); return fn.apply(this, arguments); };
      desc.set.call(this, w);
    }
  });
  var _add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opt) {
    if (typeof fn === 'function' && this !== window && this !== document && ['click', 'input', 'submit', 'change', 'keydown'].indexOf(type) >= 0) {
      var target = this;
      var w = function () { record({ k: 'handler', name: 'addEventListener("' + type + '") trên #' + (target.id || target.tagName.toLowerCase()), code: fn.toString() }); return fn.apply(this, arguments); };
      return _add.call(this, type, w, opt);
    }
    return _add.call(this, type, fn, opt);
  };
  // console và lỗi JS
  ['log', 'info', 'warn', 'error'].forEach(function (k) {
    var orig = console[k];
    console[k] = function () {
      var parts = [].map.call(arguments, function (a) { try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } catch (e) { return String(a); } });
      send(k, parts.join(' '));
      return orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (e) { record({ k: 'jserror', text: e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')' }); });
  window.addEventListener('unhandledrejection', function (e) { record({ k: 'jserror', text: 'Promise: ' + (e.reason && e.reason.message || e.reason) }); });

  // Các hàm chạy lúc tải trang được gom thành một khối PAGE_LOAD
  win = [];
  var loadWin = win;

  window.addEventListener('DOMContentLoaded', function () {
    var box = document.getElementById('msgs');
    var app = document.querySelector('.app') || document.body;
    // Hội thoại: ứng dụng vẽ lại toàn bộ khung chat, nên chỉ ghi các tin mới
    var logged = 0;
    function logNew() {
      if (!box) return;
      var msgs = box.querySelectorAll('.msg:not(.typing)');
      if (msgs.length < logged) logged = 0;
      for (var i = logged; i < msgs.length; i++) record({ k: msgs[i].classList.contains('me') ? 'user' : 'agent', text: msgs[i].textContent });
      logged = msgs.length;
    }
    if (box) new MutationObserver(logNew).observe(box, { childList: true });

    function snap() {
      var E = window.EMAILS || [];
      var act = document.querySelector('#list .mail.active .subject');
      return {
        data: JSON.stringify(E), html: app.innerHTML,
        unread: E.filter(function (e) { return e.unread; }).length,
        shown: document.querySelectorAll('#list .mail').length,
        msgs: box ? box.querySelectorAll('.msg:not(.typing)').length : 0,
        open: act ? act.textContent : ''
      };
    }
    function idOf(subject) {
      var e = (window.EMAILS || []).find(function (x) { return x.subject === subject; });
      return e ? e.id : '?';
    }
    function diff(before, after) {
      var out = [];
      if (after.open && after.open !== before.open) out.push('email đang mở: ' + idOf(after.open));
      if (after.unread !== before.unread) out.push('chưa đọc ' + before.unread + '→' + after.unread);
      if (after.shown !== before.shown) out.push('danh sách hiển thị ' + before.shown + '→' + after.shown);
      if (after.msgs !== before.msgs) out.push('hội thoại +' + (after.msgs - before.msgs) + ' tin');
      if (after.data !== before.data && after.unread === before.unread) out.push('dữ liệu email thay đổi');
      if (!out.length && after.html !== before.html) out.push('giao diện thay đổi');
      return out;
    }
    // Mở một "cửa sổ" ghi: mọi handler, lời gọi hàm, tin nhắn trong 900 ms sau hành động thuộc về hành động đó
    function action(kind, detail, delay) {
      var before = snap();
      var mine = []; win = mine;
      setTimeout(function () {
        if (win === mine) win = null;
        logNew();
        var out = diff(before, snap());
        send('block', { action: kind, detail: detail, events: mine, effect: out.length ? out.join('; ') : '', none: !out.length });
      }, delay || 900);
    }
    setTimeout(function () {
      logNew();
      if (win === loadWin) win = null;
      send('block', { action: 'PAGE_LOAD', detail: location.pathname, events: loadWin, effect: 'trang đã sẵn sàng', none: false });
    }, 300);

    // Lắng nghe ở pha capture (chạy TRƯỚC handler của ứng dụng) bằng addEventListener gốc
    _add.call(document, 'click', function (ev) {
      var b = ev.target.closest && ev.target.closest('button');
      if (!b || (b.form && b.type === 'submit')) return; // nút gửi trong form: ghi ở sự kiện submit
      var label = (b.textContent || '').trim() || b.getAttribute('aria-label') || '(không nhãn)';
      if (b.classList.contains('mail')) {
        var s = b.querySelector('.subject'); var subj = s ? s.textContent : label;
        action('CLICK_EMAIL', idOf(subj) + ' "' + subj + '"');
      } else if (b.classList.contains('tag')) action('CLICK_TAG', '"' + label.replace(/\\d+$/, '') + '"');
      else if (b.classList.contains('chip')) action('CLICK_CHIP', '"' + label + '"');
      else action('CLICK_BUTTON', '"' + label + '"');
    }, true);
    _add.call(document, 'submit', function () {
      var d = document.getElementById('draft'); var v = d ? d.value.trim() : '';
      action('SEND_REQUEST', v ? '"' + v + '"' : '(trống)');
    }, true);
    // Ô tìm kiếm: gom các phím gõ liên tiếp thành một hành động
    var searchTimer = null, searchBefore = null, searchWin = null;
    _add.call(document, 'input', function (ev) {
      if (ev.target.id !== 'search') return;
      if (searchTimer) clearTimeout(searchTimer);
      else { searchBefore = snap(); searchWin = []; win = searchWin; }
      searchTimer = setTimeout(function () {
        searchTimer = null;
        if (win === searchWin) win = null;
        var out = diff(searchBefore, snap());
        send('block', { action: 'SEARCH', detail: '"' + ev.target.value + '"', events: searchWin, effect: out.length ? out.join('; ') : 'danh sách không đổi', none: false });
      }, 700);
    }, true);
  });
})();
</script>`;

// ------------------------------------------------------------------ in log ra terminal
function printEvents(events) {
  // Gộp các đoạn lặp lại liền kề (dài 1–3 sự kiện), ví dụ mỗi phím gõ tìm kiếm:
  // HANDLER input → renderList()  lặp 3 lần  ⇒ in một lần kèm ×3
  const key = e => e.k + '|' + (e.name || '') + '|' + (e.loc || '') + '|' + (e.code || '') + '|' + (e.text || '');
  const merged = [];
  for (let i = 0; i < events.length;) {
    let done = false;
    for (let p = 3; p >= 1 && !done; p--) {
      const seg = events.slice(i, i + p).map(key).join('§');
      let n = 1;
      while (i + (n + 1) * p <= events.length && events.slice(i + n * p, i + (n + 1) * p).map(key).join('§') === seg) n++;
      if (n > 1) { events.slice(i, i + p).forEach((e, j) => merged.push({ ...e, n, first: j === 0, p })); i += n * p; done = true; }
    }
    if (!done) { merged.push({ ...events[i], n: 1 }); i++; }
  }
  for (const e of merged) {
    if (e.n > 1 && e.first && e.p > 1) sub(C.gray, `┌ ${e.p} bước sau lặp lại ${e.n} lần:`);
    const times = e.n > 1 && e.p === 1 ? ` ×${e.n}` : '';
    if (e.k === 'handler') sub(C.blue, `⤷ HANDLER  ${e.name} (${findLine(e.code)})${times}: ${cut(oneLine(e.code), 110)}`);
    else if (e.k === 'call') sub(C.cyan, `⤷ GỌI HÀM  ${e.name.padEnd(38)} ${C.gray}${e.loc}${times}`);
    else if (e.k === 'user') sub(C.green, `[NGƯỜI DÙNG] ${oneLine(e.text)}`);
    else if (e.k === 'agent') sub(C.magenta, `[AGENT] ${cut(e.text.replace(/\n+/g, ' ⏎ '), 200)}`);
    else if (e.k === 'jserror') sub(C.red, `[LỖI JS] ${e.text}`);
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');

  if (req.method === 'POST' && url.pathname === '/__log') {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      try {
        const { type, msg } = JSON.parse(body);
        if (type === 'block') {
          const b = JSON.parse(msg);
          log(C.yellow, `[ACTION: ${b.action}]`, b.detail);
          printEvents(TRACE ? b.events : b.events.filter(e => e.k !== 'call' && e.k !== 'handler'));
          if (b.none) sub(C.red, '↳ ⚠ không có phản ứng gì — không có hàm nào xử lý (nút không có chức năng)');
          else if (b.effect) sub(C.gray, '↳ ' + b.effect);
        } else if (type === 'trace') {
          printEvents([JSON.parse(msg)]);
        } else {
          const one = msg.replace(/\n+/g, ' ⏎ ');
          if (type === 'error') log(C.red, '[BROWSER error]', one);
          else if (type === 'warn') log(C.yellow, '[BROWSER warn]', one);
          else log(C.cyan, '[BROWSER]', one);
        }
      } catch (e) { /* bỏ qua log hỏng */ }
      res.writeHead(204); res.end();
    });
    return;
  }

  const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.resolve(APP_DIR, rel);
  const hidden = rel.split(/[\\/]/).some(p => p.startsWith('.')); // chặn .env, .git, ...
  if (hidden || !file.startsWith(APP_DIR + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    log(C.yellow, '[HTTP]', `${req.method} ${url.pathname} → 404`);
    res.writeHead(404); return res.end('Not found');
  }
  log(C.gray, '[HTTP]', `${req.method} ${url.pathname} → 200`);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  const base = path.basename(file);
  if (path.extname(file) === '.html') {
    return res.end(fs.readFileSync(file, 'utf8').replace(/<head([^>]*)>/i, m => m + BRIDGE));
  }
  if (TRACE && TRACE_FILES.includes(base)) {
    served[base] = instrument(base, fs.readFileSync(file, 'utf8'));
    return res.end(served[base]);
  }
  fs.createReadStream(file).pipe(res);
}).on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang bị dùng. Chạy với cổng khác: $env:PORT=3001; npm start` : e.message);
  process.exit(1);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`\nỨng dụng: ${APP_DIR}`);
  console.log(`Theo dõi hàm: ${TRACE ? 'BẬT (' + TRACE_FILES.join(', ') + ')' : 'TẮT'}`);
  console.log(`Mở trình duyệt: ${C.cyan}http://localhost:${PORT}${C.reset}`);
  console.log('Log hiện bên dưới. Nhấn Ctrl + C để dừng.\n');
});
