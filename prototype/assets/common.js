/* ============ 共用：语言 / 舞台缩放 / 动作分发 / 提示 ============ */
let lang = localStorage.getItem('board-lang') || 'zh';

/* t('key') 取界面文案；L({zh,en}) 取数据里的双语字段 */
const t = (k, vars) => {
  let s = (I18N[lang] && I18N[lang][k]) ?? I18N.zh[k] ?? k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b);
  return s;
};
const L = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.zh));

const $ = (h) => { const tp = document.createElement('template'); tp.innerHTML = h.trim(); return tp.content.firstElementChild; };
const stage = document.getElementById('stage');

/* 1600×1000 的画布等比缩放到窗口 */
function fit() {
  const s = Math.min(innerWidth / 1600, innerHeight / 1000);
  stage.style.setProperty('--s', s);
}
addEventListener('resize', fit);
fit();

function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh' : 'en';
  document.body.classList.toggle('en', lang === 'en');
}
applyLang();

/* 页面在各自脚本里注册：ACT.xxx = (el, e) => {} ；RENDER = () => {} */
const ACT = {
  lang(el) {
    lang = lang === 'zh' ? 'en' : 'zh';
    localStorage.setItem('board-lang', lang);
    applyLang();
    RENDER();
    const f = stage.querySelector('[data-act="lang"]');
    if (f) { f.classList.add('flipping'); setTimeout(() => f.classList.remove('flipping'), 500); }
  },
};
let RENDER = () => {};

function go(href) {
  document.body.classList.add('leaving');
  setTimeout(() => (location.href = href), 220);
}

stage.addEventListener('click', (e) => {
  const el = e.target.closest('[data-href],[data-act]');
  if (!el || !stage.contains(el)) return;
  if (el.dataset.href) return go(el.dataset.href);
  const fn = ACT[el.dataset.act];
  if (fn) { e.stopPropagation(); fn(el, e); }
});
stage.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-href],[data-act]')) { e.preventDefault(); e.target.click(); }
});
/* 从缓存返回时恢复可见 */
addEventListener('pageshow', () => document.body.classList.remove('leaving'));

/* ---------- 提示纸条 ---------- */
let toastTimer;
function toast(msg) {
  let el = stage.querySelector('.toast');
  if (!el) { el = $(`<div class="toast"></div>`); stage.appendChild(el); }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2400);
}

/* ---------- 弹出卡片 ---------- */
function modal(html) {
  const bg = $(`<div class="modal-bg"><div class="modal"><div class="tape"></div><span class="x" data-act="close" tabindex="0">×</span>${html}</div></div>`);
  stage.appendChild(bg);
  requestAnimationFrame(() => bg.classList.add('on'));
  const close = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 250); removeEventListener('keydown', esc); };
  const esc = (e) => e.key === 'Escape' && close();
  addEventListener('keydown', esc);
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-act="close"]')) close(); });
}

/* 可点击物件的属性：data-act / data-href + 键盘可达 */
const act = (a, extra = '') => `data-act="${a}" tabindex="0" role="button" ${extra}`;
const href = (h) => `data-href="${h}" tabindex="0" role="link"`;

/* ---------- 留言：示例 + 本机留的，新的在前 ---------- */
const MY_NOTES_KEY = 'board-notes';
const myNotes = () => { try { return JSON.parse(localStorage.getItem(MY_NOTES_KEY)) || []; } catch { return []; } };
const saveMyNotes = (list) => localStorage.setItem(MY_NOTES_KEY, JSON.stringify(list));
const guestNotes = () => [...myNotes().map((n) => ({ ...n, mine: true })), ...GUEST_NOTES];
/* 访客写的字要转义，换行变 <br> */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const noteHTML = (n) => esc(n.text).replace(/\n/g, '<br>');
const noteWho = (n) => '— ' + (n.who ? esc(n.who) : t('gb.anon'));

/* 桌面页顶部：返回墙面的吊牌 + 语言木牌 */
const deskTop = () => `
  <div class="obj back hot" ${href('index.html')}><b>${t('back.b')}</b><span>${t('back.s')}</span></div>
  <div class="obj flip" ${act('lang')} aria-label="中文 / English"><b>${lang === 'zh' ? '中' : 'EN'}</b><span>${lang === 'zh' ? 'EN' : '中'} ↻</span></div>`;

/* 复制邮箱（关于我 / 信箱共用） */
ACT.copy = () => {
  const done = () => toast(t('contact.copied'));
  if (navigator.clipboard) navigator.clipboard.writeText(SITE.email).then(done, () => toast(SITE.email));
  else toast(SITE.email);
};
