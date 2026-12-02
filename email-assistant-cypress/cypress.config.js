const { defineConfig } = require('cypress');
const fs = require('fs');
const path = require('path');

// Thư mục mã nguồn ứng dụng (mặc định: thư mục email-assistant nằm cạnh project này)
const APP_DIR = path.resolve(process.env.APP_DIR || path.join(__dirname, '..', 'email-assistant'));
const REPORT_DIR = path.join(__dirname, 'cypress', 'reports');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
    defaultCommandTimeout: 8000,
    env: { APP_DIR },
    setupNodeEvents(on, config) {
      const records = [];

      const writeReport = () => {
        fs.mkdirSync(REPORT_DIR, { recursive: true });
        const sorted = [...records].sort((a, b) => a.id.localeCompare(b.id));
        const count = sorted.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {});
        fs.writeFileSync(path.join(REPORT_DIR, 'ket_qua_kiem_thu.json'),
          JSON.stringify({ app: APP_DIR, date: new Date().toISOString(), count, results: sorted }, null, 2));
        const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n+/g, ' / ');
        const md = [
          '# Kết quả kiểm thử (Cypress) — Hộp thư AI', '',
          `Ngày chạy: ${new Date().toLocaleString('vi-VN')}  `,
          `Tổng: ${sorted.length} test case — ` + Object.entries(count).map(([k, v]) => `${k}: ${v}`).join(', '), '',
          '| Test case | Mục tiêu | Kết quả thực tế | Trạng thái |', '|---|---|---|---|',
          ...sorted.map(r => `| ${r.id} | ${esc(r.title)} | ${[...r.actual, ...(r.error ? ['Assertion: ' + r.error] : [])].map(esc).join('<br>')} | ${r.status} |`),
        ];
        fs.writeFileSync(path.join(REPORT_DIR, 'ket_qua_kiem_thu.md'), md.join('\n'));
        return count;
      };

      on('task', {
        record(r) {
          const i = records.findIndex(x => x.id === r.id);
          if (i >= 0) records[i] = r; else records.push(r);
          writeReport();
          return null;
        },
        listAppFiles() { return fs.readdirSync(APP_DIR); },
        fileExists(name) { return fs.existsSync(path.join(APP_DIR, name)); },
      });

      on('after:run', () => {
        if (!records.length) return;
        const count = writeReport();
        console.log('\n=== TỔNG HỢP KIỂM THỬ ===');
        console.log(`${records.length} test case — ` + Object.entries(count).map(([k, v]) => `${k}: ${v}`).join(', '));
        console.log('Báo cáo: ' + path.join(REPORT_DIR, 'ket_qua_kiem_thu.md'));
      });

      return config;
    },
  },
});
