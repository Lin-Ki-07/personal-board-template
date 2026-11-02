/* ============ 共用：语言 / 舞台缩放 / 动作分发 / 提示 ============ */
let lang = localStorage.getItem('board-lang') || 'zh';

/* 直接打开任一页面时，先进入保留音乐的外层页面 */
if (window === window.top) {
  const page = location.pathname.split('/').pop() || 'index.html';
  const query = new URLSearchParams({ page, query: location.search });
  location.replace('shell.html?' + query);
}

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

/* ---------- 桌面页音乐：播放状态来自外层 shell.html（切页不断），这里只负责显示和发指令 ---------- */
const musicState = { on: false, i: 0, time: 0, volume: 0.6, muted: false };
const musicSend = (action, value) => parent.postMessage({ boardMusic: action, value }, '*');
const DM_STEPS = 5;
const songLabel = (s) => s.title + ' — ' + L(s.artist);
const dmSetVolume = (v) => musicSend('volume', Math.min(1, Math.max(0, v)));

/* 桌面页右上角的耳机：点图标播放 / 暂停；悬停展开音量和重播 */
const musicWidget = () => {
  const lvl = musicState.muted ? 0 : Math.round(musicState.volume * DM_STEPS);
  return `<div class="dm${musicState.on ? ' playing' : ''}">
    <div class="obj hot dm-tile" ${act('deskMusic')} aria-label="${t('phones.idle')}" title="${t('phones.idle')}">
      <svg class="ic-hp" width="30" height="30" viewBox="0 0 30 30"><path d="M5 18 V14 a10 10 0 0 1 20 0 V18" fill="none" stroke="#2a1a0e" stroke-width="2.4" stroke-linecap="round"/><rect x="2.5" y="16" width="5.5" height="9" rx="2.5" fill="#2a1a0e"/><rect x="22" y="16" width="5.5" height="9" rx="2.5" fill="#2a1a0e"/></svg>
      <svg class="ic-play" width="9" height="11" viewBox="0 0 9 11"><path d="M0 0 L9 5.5 L0 11Z" fill="#2a1a0e"/></svg>
      <svg class="ic-pause" width="9" height="11" viewBox="0 0 9 11"><rect width="3" height="11" fill="#2a1a0e"/><rect x="6" width="3" height="11" fill="#2a1a0e"/></svg>
    </div>
    <div class="dm-panel"><div class="dm-card">
      <div class="dm-title">${musicState.on || musicState.time > 0 ? songLabel(PLAYLIST[musicState.i]) : t('phones.idle')}</div>
      <div class="dm-row">
        <b ${act('dmReplay')} title="${t('phones.replay')}">↺</b>
        ${PLAYLIST.length > 1 ? `<b ${act('dmNext')} title="${t('phones.next')}">⏭</b>` : ''}
        <b class="dm-mute" ${act('dmMute')} title="${t('phones.mute')}">${lvl ? '🔈' : '🔇'}</b>
        <span class="dm-vol">${Array.from({ length: DM_STEPS }, (_, k) =>
          `<i class="${k < lvl ? 'on' : ''}" ${act('dmVol', `data-v="${k + 1}" aria-label="${t('phones.vol')} ${k + 1}/${DM_STEPS}"`)}></i>`).join('')}</span>
      </div>
    </div></div>
  </div>`;
};

/* 外层状态变了：只更新耳机上的文字和格子，不重画整页 */
function syncDeskMusic() {
  const dm = stage.querySelector('.dm');
  if (!dm) return;
  const lvl = musicState.muted ? 0 : Math.round(musicState.volume * DM_STEPS);
  dm.classList.toggle('playing', musicState.on);
  dm.querySelector('.dm-title').textContent = musicState.on || musicState.time > 0 ? songLabel(PLAYLIST[musicState.i]) : t('phones.idle');
  dm.querySelector('.dm-mute').textContent = lvl ? '🔈' : '🔇';
  dm.querySelectorAll('.dm-vol i').forEach((b, k) => b.classList.toggle('on', k < lvl));
}

addEventListener('message', (e) => {
  if (e.source !== parent || !e.data?.boardMusicState) return;
  const s = e.data.boardMusicState;
  Object.assign(musicState, s);
  syncDeskMusic();
  if (s.event === 'error') toast(t('phones.err') + PLAYLIST[s.i].src);
  if (typeof musicStateChanged === 'function') musicStateChanged(s);
});
addEventListener('load', () => musicSend('state'));

/* 滚轮在耳机上也能调音量 */
stage.addEventListener('wheel', (e) => {
  if (!e.target.closest('.dm')) return;
  e.preventDefault();
  const cur = musicState.muted ? 0 : musicState.volume;
  dmSetVolume(Math.round((cur + (e.deltaY < 0 ? 1 : -1) / DM_STEPS) * DM_STEPS) / DM_STEPS);
}, { passive: false });

/* 桌面页顶部：返回墙面的吊牌 + 耳机 + 语言木牌 */
const deskTop = () => `
  <div class="obj back hot" ${href('index.html')}><b>${t('back.b')}</b><span>${t('back.s')}</span></div>
  ${musicWidget()}
  <div class="obj flip" ${act('lang')} aria-label="中文 / English"><b>${lang === 'zh' ? '中' : 'EN'}</b><span>${lang === 'zh' ? 'EN' : '中'} ↻</span></div>`;

ACT.deskMusic = () => musicSend('toggle');
ACT.dmReplay = () => musicSend('replay');
ACT.dmNext = () => musicSend('next');
ACT.dmMute = () => musicSend('mute');
ACT.dmVol = (el) => dmSetVolume(+el.dataset.v / DM_STEPS);

/* 直接打开子页面时，转到外层 shell.html（音乐要在外层才不会断） */
if (top === self) location.replace('shell.html?p=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));

/* 复制邮箱（关于我 / 信箱共用） */
ACT.copy = () => {
  const done = () => toast(t('contact.copied'));
  if (navigator.clipboard) navigator.clipboard.writeText(SITE.email).then(done, () => toast(SITE.email));
  else toast(SITE.email);
};
