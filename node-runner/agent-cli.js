// Chạy agent của email-assistant ngay trong terminal Node.js (không cần trình duyệt).
//   npm run agent       (hoặc: node agent-cli.js)
// Gõ câu hỏi như trong khung chat. Lệnh đặc biệt:
//   /ds          xem danh sách email (id, chưa đọc, tiêu đề)
//   /mo e3       mở email e3 (để thử "Soạn trả lời email đang mở")
//   /thoat       thoát
// Mỗi câu hỏi in log: thời gian xử lý, nhánh xử lý, dữ liệu trả về và lỗi (nếu có).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const readline = require('readline');

const APP_DIR = path.resolve(process.env.APP_DIR || path.join(__dirname, '..', 'email-assistant'));
const C = { gray: '\x1b[90m', cyan: '\x1b[36m', yellow: '\x1b[33m', red: '\x1b[31m', green: '\x1b[32m', magenta: '\x1b[35m', reset: '\x1b[0m' };

// Nạp data.js và agent.js vào một "window" giả lập
const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['data.js', 'agent.js']) {
  const file = path.join(APP_DIR, f);
  if (!fs.existsSync(file)) { console.error('Không thấy ' + file); process.exit(1); }
  vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: f });
}
const EMAILS = sandbox.EMAILS;
const ctx = { selectedId: EMAILS[0] && EMAILS[0].id };

// Đoán nhánh xử lý mà agent đã dùng (để dễ dò lỗi hiểu sai ý định)
const branch = (l) => l.includes('đính kèm') ? 'đính kèm' : l.includes('việc') ? 'việc cần làm'
  : (l.includes('trả lời') || l.includes('soạn')) ? 'soạn nháp' : l.startsWith('tìm') ? 'tìm kiếm'
  : (l.includes('tóm tắt') || l.includes('chưa đọc')) ? 'tóm tắt chưa đọc' : 'khác/mặc định';

console.log(`\nĐã nạp ${EMAILS.length} email từ ${APP_DIR}`);
console.log(`Email đang mở: ${ctx.selectedId}. Gõ /ds để xem danh sách, /thoat để thoát.\n`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: `${C.green}Bạn> ${C.reset}` });
rl.prompt();
rl.on('line', (line) => {
  const t = line.trim();
  if (!t) return rl.prompt();
  if (t === '/thoat') return rl.close();
  if (t === '/ds') {
    EMAILS.forEach(e => console.log(`  ${e.id === ctx.selectedId ? '▶' : ' '} ${e.id}  ${e.unread ? '● chưa đọc' : '  đã đọc  '}  ${e.subject} — ${e.from}`));
    return rl.prompt();
  }
  if (t.startsWith('/mo ')) {
    const id = t.slice(4).trim(); const e = EMAILS.find(x => x.id === id);
    if (!e) console.log(`${C.yellow}Không có email ${id}${C.reset}`);
    else { ctx.selectedId = id; e.unread = false; console.log(`Đã mở ${id}: ${e.subject}`); }
    return rl.prompt();
  }

  const start = process.hrtime.bigint();
  try {
    const r = sandbox.localAgent(t, ctx);
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${C.gray}[LOG] nhánh: ${branch(t.toLowerCase())} | thời gian: ${ms.toFixed(2)} ms | trả về: ${JSON.stringify(Object.keys(r))}${r.search !== undefined ? ` | search="${r.search}"` : ''}${C.reset}`);
    console.log(`${C.magenta}Agent>${C.reset} ${r.reply.replace(/\n/g, '\n        ')}\n`);
  } catch (e) {
    console.log(`${C.red}[LỖI] ${e.message}${C.reset}`);
    console.log(`${C.gray}${(e.stack || '').split('\n').slice(1, 4).join('\n')}${C.reset}\n`);
  }
  rl.prompt();
}).on('close', () => { console.log('Tạm biệt!'); process.exit(0); });
