(function () {
  const EMAILS = window.EMAILS;
  const state = {
    selectedId: 'e1',
    query: '',
    tag: 'all',
    msgs: [{ me: false, text: 'Chào bạn! Mình đã đọc hộp thư: 3 email chưa đọc, 2 việc có hạn trong tuần. Bạn muốn mình tóm tắt, tìm kiếm hay soạn trả lời?' }]
  };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function renderTags() {
    const box = $('tags');
    box.replaceChildren();
    window.TAGS.forEach(([id, label]) => {
      const b = el('button', 'tag' + (state.tag === id ? ' active' : ''));
      const count = id === 'all' ? EMAILS.length : EMAILS.filter(e => e.tag === id).length;
      b.append(el('span', null, label), el('span', null, String(count)));
      b.onclick = () => { state.tag = id; render(); };
      box.append(b);
    });
  }

  function renderList() {
    const list = EMAILS.filter(e => (state.tag === 'all' || e.tag === state.tag) && window.matchesQuery(e, state.query));
    const unread = EMAILS.filter(e => e.unread).length;
    $('count').textContent = state.query
      ? list.length + ' kết quả cho "' + state.query + '"'
      : list.length + ' email · ' + unread + ' chưa đọc';
    const box = $('list');
    box.replaceChildren();
    if (!list.length) { box.append(el('div', 'empty', 'Không tìm thấy email phù hợp.')); return; }
    list.forEach(e => {
      const b = el('button', 'mail' + (e.id === state.selectedId ? ' active' : ''));
      const top = el('div', 'mail-top');
      if (e.unread) top.append(el('span', 'dot'));
      top.append(el('span', 'from', e.from));
      if (e.att) {
        const clip = el('span', 'muted small', 'Tệp');
        clip.title = 'Có tệp đính kèm';
        top.append(clip);
      }
      top.append(el('span', 'muted small', e.time));
      b.append(top, el('div', 'subject', e.subject), el('div', 'preview', e.preview));
      b.onclick = () => { state.selectedId = e.id; e.unread = false; render(); };
      box.append(b);
    });
  }

  function renderReader() {
    const e = EMAILS.find(x => x.id === state.selectedId);
    const r = $('reader');
    r.replaceChildren();

    const head = el('div');
    head.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    const meta = el('div', 'meta');
    const who = el('span');
    who.append(el('strong', null, e.from), document.createTextNode(' · ' + e.time));
    meta.append(el('span', 'avatar', e.ini), who);
    head.append(el('h2', null, e.subject), meta);

    const sum = el('div', 'summary');
    sum.append(el('div', 'summary-title', 'Tóm tắt bởi trợ lý'));
    const ul = el('ul');
    e.sum.forEach(s => ul.append(el('li', null, s)));
    sum.append(ul);
    if (e.todo.length) {
      sum.append(el('div', 'section-label', 'Việc cần làm'));
      e.todo.forEach(t => {
        const lab = el('label', 'todo');
        const cb = el('input'); cb.type = 'checkbox';
        lab.append(cb, el('span', null, t));
        sum.append(lab);
      });
    }
    const actions = el('div', 'actions');
    const replyBtn = el('button', 'btn primary', 'Soạn trả lời bằng AI');
    replyBtn.onclick = () => ask('Soạn trả lời email đang mở');
    actions.append(replyBtn, el('button', 'btn', 'Tạo lời nhắc'), el('button', 'btn', 'Lưu trữ'));
    sum.append(actions);

    r.append(head, sum, el('div', 'body', e.body));
  }

  function renderMsgs() {
    const box = $('msgs');
    box.replaceChildren();
    state.msgs.forEach(m => box.append(el('div', 'msg ' + (m.me ? 'me' : 'ai') + (m.typing ? ' typing' : ''), m.text)));
    box.scrollTop = box.scrollHeight;
  }

  function renderChips() {
    const box = $('chips');
    ['Tóm tắt email chưa đọc', 'Tìm email có tệp đính kèm', 'Việc cần làm tuần này', 'Soạn trả lời email đang mở'].forEach(label => {
      const c = el('button', 'chip', label);
      c.onclick = () => ask(label);
      box.append(c);
    });
  }

  function render() { renderTags(); renderList(); renderReader(); renderMsgs(); }

  // Gọi backend (server.js). Nếu mở thẳng file index.html (không có server) thì dùng agent giả lập.
  async function callAgent(text) {
    const history = state.msgs.filter(m => !m.typing).map(m => ({ me: m.me, text: m.text }));
    try {
      const r = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: history, selectedId: state.selectedId })
      });
      const data = await r.json();
      if (!r.ok) return { reply: 'Xin lỗi, có trục trặc: ' + (data.error || 'lỗi không rõ') };
      return data;
    } catch (e) {
      await new Promise(r => setTimeout(r, 300));
      return window.localAgent(text, { selectedId: state.selectedId });
    }
  }

  async function loadMode() {
    const el = document.querySelector('.agent-status');
    try {
      const r = await fetch('/api/config');
      const c = await r.json();
      el.textContent = c.realAI ? 'Đang hoạt động · AI thật (' + c.model + ')' : 'Đang hoạt động · chế độ giả lập';
    } catch (e) {
      el.textContent = 'Đang hoạt động · chế độ giả lập (offline)';
    }
  }

  async function ask(text) {
    if (!text || !text.trim()) return;
    state.msgs.push({ me: true, text: text.trim() });
    const typing = { me: false, text: 'Đang suy nghĩ…', typing: true };
    state.msgs.push(typing);
    renderMsgs();
    const res = await callAgent(text);
    state.msgs.pop();
    state.msgs.push({ me: false, text: res.reply });
    if (res.search != null) { state.query = res.search; state.tag = 'all'; $('search').value = res.search; }
    render();
  }

  $('search').addEventListener('input', (ev) => { state.query = ev.target.value; renderList(); });
  $('ask').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const v = $('draft').value;
    $('draft').value = '';
    ask(v);
  });

  renderChips();
  render();
  loadMode();
})();
