/* ============ 留言板：软木板 + 便利贴本 ============ */
const MAX_LEN = 40;
const PER_PAGE = 15;                 // 5 列 × 3 行
const draft = { c: 0, text: '', who: '' };
let page = 1, fresh = null;          // fresh：刚钉上去的那张，播一次落下动画

/* 同一张便利贴每次都歪同样的角度、偏同样的位置 */
const jitter = (seed, k) => {
  let h = 0;
  for (const ch of seed + k) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((h >>> 0) % 1000) / 1000 - 0.5;
};
const keyOf = (n) => n.id || n.date + n.text;
const pins = ['#B5462F', '#2E5A88', '#D9A441', '#3B2A20'];

function noteOnBoard(n, i) {
  const k = keyOf(n), col = i % 5, row = Math.floor(i / 5);
  const x = 40 + col * 200 + jitter(k, 'x') * 34, y = 52 + row * 228 + jitter(k, 'y') * 30;
  return `<div class="obj gnote${n.mine ? ' mine' : ''}${k === fresh ? ' fresh' : ''}" style="left:${x}px;top:${y}px;--r:${(jitter(k, 'r') * 10).toFixed(1)}deg;background:${NOTE_COLORS[n.c] || NOTE_COLORS[0]}">
    <div class="pin" style="left:79px;top:-5px;--pc:${pins[Math.abs(Math.round(jitter(k, 'p') * 7)) % 4]}"></div>
    <div class="txt">${noteHTML(n)}</div>
    <div class="who">${noteWho(n)}</div>
    <div class="date">${n.date}${n.mine ? ` · ${t('gb.mine')}` : ''}</div>
    ${n.mine ? `<span class="tear" ${act('tear', `data-id="${n.id}"`)} title="${t('gb.tear')}">×</span>` : ''}
  </div>`;
}

function renderBoard() {
  const all = guestNotes(), pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  page = Math.min(page, pages);
  const shown = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const board = stage.querySelector('.cork .notes');
  board.innerHTML = shown.map(noteOnBoard).join('');
  stage.querySelector('.cork-count').textContent = t('gb.count', { n: all.length });
  stage.querySelector('.cork .pager').innerHTML = pages < 2 ? '' : `
    <span class="${page === 1 ? 'off' : ''}" ${page > 1 ? act('page', `data-p="${page - 1}"`) : ''}>←</span>
    <em>${page} / ${pages}</em>
    <span class="${page === pages ? 'off' : ''}" ${page < pages ? act('page', `data-p="${page + 1}"`) : ''}>→</span>`;
  fresh = null;
}

function render() {
  document.title = (lang === 'zh' ? '留言板' : 'Guestbook') + ' — YOUR NAME';
  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">GUESTBOOK</div>
  <div class="abs meta-line title-sub">${t('gb.sub')}</div>
  <div class="abs meta-line cork-count"></div>
  <div class="abs cork-frame"><div class="cork"><div class="notes"></div><div class="pager"></div></div></div>

  <div class="obj writer">
    <div class="pin" style="left:150px;top:-5px"></div>
    <div class="stack"><i></i><i></i></div>
    <div class="sheet" style="background:${NOTE_COLORS[draft.c]}">
      <div class="lbl">${t('gb.pad')}</div>
      <textarea maxlength="${MAX_LEN}" rows="4" placeholder="${t('gb.ph')}" aria-label="${t('gb.ph')}">${esc(draft.text)}</textarea>
      <div class="left">${t('gb.left', { n: MAX_LEN - draft.text.length })}</div>
      <input type="text" maxlength="12" placeholder="${t('gb.who')}" aria-label="${t('gb.who')}" value="${esc(draft.who)}">
    </div>
  </div>
  <div class="abs swatches">${NOTE_COLORS.map((c, i) =>
    `<span class="${i === draft.c ? 'on' : ''}" style="background:${c}" ${act('color', `data-c="${i}" aria-label="${i + 1}"`)}></span>`).join('')}</div>
  <div class="obj abs pin-btn" ${act('post')}><b>📌</b>${t('gb.pin')}</div>
  <div class="abs local-tip">${t('gb.local')}</div>`;

  const ta = stage.querySelector('.writer textarea'), who = stage.querySelector('.writer input');
  ta.addEventListener('input', () => {
    draft.text = ta.value;
    stage.querySelector('.writer .left').textContent = t('gb.left', { n: MAX_LEN - ta.value.length });
  });
  who.addEventListener('input', () => (draft.who = who.value));
  /* 在输入框里按空格 / 回车不要触发全局的按钮键盘逻辑；Ctrl+Enter 直接钉 */
  for (const el of [ta, who]) el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || el === who)) { e.preventDefault(); ACT.post(); }
  });
  renderBoard();
}

ACT.color = (el) => {
  draft.c = +el.dataset.c;
  stage.querySelector('.writer .sheet').style.background = NOTE_COLORS[draft.c];
  stage.querySelectorAll('.swatches span').forEach((s, i) => s.classList.toggle('on', i === draft.c));
};

ACT.post = () => {
  const text = draft.text.trim().replace(/\n{3,}/g, '\n\n');
  if (!text) { toast(t('gb.empty')); stage.querySelector('.writer textarea').focus(); return; }
  const d = new Date(), pad = (x) => String(x).padStart(2, '0');
  const note = { id: 'm' + d.getTime(), c: draft.c, text, who: draft.who.trim(), date: `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}` };
  saveMyNotes([note, ...myNotes()]);
  draft.text = ''; draft.who = '';
  fresh = note.id; page = 1;
  /* 便利贴本最上面那张「撕下来」，再换一张新的 */
  const sheet = stage.querySelector('.writer .sheet');
  sheet.classList.add('peel');
  setTimeout(() => {
    sheet.classList.remove('peel');
    stage.querySelector('.writer textarea').value = '';
    stage.querySelector('.writer input').value = '';
    stage.querySelector('.writer .left').textContent = t('gb.left', { n: MAX_LEN });
    renderBoard();
    toast(t('gb.done'));
  }, 380);
};

ACT.tear = (el) => {
  const card = el.closest('.gnote');
  card.classList.add('torn');
  setTimeout(() => { saveMyNotes(myNotes().filter((n) => n.id !== el.dataset.id)); renderBoard(); }, 350);
};

ACT.page = (el) => { page = +el.dataset.p; renderBoard(); };

RENDER = render;
render();
