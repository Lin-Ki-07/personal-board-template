/* ============ 首页：软木板墙 ============ */
/* 主题：?v=1/2/3，记住上次的选择 */
let v = new URLSearchParams(location.search).get('v') || localStorage.getItem('board-theme') || '1';
if (!['1', '2', '3'].includes(v)) v = '1';
localStorage.setItem('board-theme', v);
document.body.classList.add('v' + v);

let torn = false;   // 台历今天这页是否已撕掉
let latestArticle = onlineArticles ? null : BLOG[0];
let latestState = onlineArticles ? 'loading' : 'ready';

const BOARD = WORKS.filter((w) => w.board);
const person = `<svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="48" r="24" fill="#6d5c48"/><path d="M14 120 C18 86 40 76 60 76 C80 76 102 86 106 120Z" fill="#6d5c48"/></svg>`;

/* ---------- 物件模板 ---------- */
const T = {
  dymo: () => `<div class="obj dymo">CURIOUS ABOUT THE WORLD.</div>`,
  badge: () => `<div class="obj badge hot" ${href('about.html')}><div class="hook"></div>
    <div class="strap"><span>CURIOUS · ABOUT · THE · WORLD · CURIOUS · ABOUT</span></div><div class="clip"></div>
    <div class="card"><div class="band"><div class="slot"></div></div>
      <div class="row"><span>No.001</span><span>VISITOR PASS</span></div>
      <div class="photo">${person}</div>
      <div class="sticker">STAY<br>CURI<br>OUS</div>
      <div class="name">${t('badge.name')}</div><div class="ename">${t('badge.ename')}</div>
      <div class="role">Generalist · Maker</div><div class="barcode"></div></div></div>`,
  shelf: () => `<div class="obj shelf"><div class="jar"></div><div class="plant">
      <i style="left:6px;transform:rotate(-24deg)"></i><i style="left:14px;height:42px"></i><i style="left:22px;transform:rotate(22deg)"></i></div><div class="board"></div></div>`,
  phones: () => `<div class="obj phones${player.on ? ' playing' : ''}" ${act('music')} aria-label="${t('phones.idle')}"><div class="hook"></div>
      <div class="notes-fly"><i>♪</i><i>♫</i><i>♪</i></div><svg width="170" height="190" viewBox="0 0 170 190">
      <path d="M28 118 V84 a57 57 0 0 1 114 0 V118" fill="none" stroke="#1c1815" stroke-width="11" stroke-linecap="round"/>
      <path d="M40 92 a45 45 0 0 1 90 0" fill="none" stroke="#7a5638" stroke-width="5" stroke-linecap="round" opacity=".9"/>
      <rect x="10" y="104" width="40" height="70" rx="18" fill="#26201c"/><rect x="120" y="104" width="40" height="70" rx="18" fill="#26201c"/>
      <rect x="40" y="112" width="12" height="54" rx="6" fill="#6b4a32"/><rect x="118" y="112" width="12" height="54" rx="6" fill="#6b4a32"/>
      <circle cx="30" cy="139" r="7" fill="#3a322c"/><circle cx="140" cy="139" r="7" fill="#3a322c"/>
      <circle cx="140" cy="139" r="2.5" fill="#D9A441"/></svg>
      <div class="np" data-act="np"><span class="txt">${npText()}</span>${controls()}</div></div>`,
  clock: () => {
    /* 参考 SEIKO 挂钟：深棕亮面塑料外圈、奶油色表盘、细衬线全数字、黑色锥形指针、金色细秒针 */
    const C = 88, R = 72;
    let dots = ''; for (let i = 0; i < 60; i++) { if (i % 5 === 0) continue; const a = i * 6 * Math.PI / 180;
      dots += `<circle cx="${C + Math.sin(a) * R}" cy="${C - Math.cos(a) * R}" r="1" fill="#3a332b"/>`; }
    let nums = ''; for (let n = 1; n <= 12; n++) { const a = n * 30 * Math.PI / 180, r = 58;
      nums += `<text x="${C + Math.sin(a) * r}" y="${C - Math.cos(a) * r + 7.5}" text-anchor="middle" font-family="Georgia,serif" font-size="18.5" fill="#1f1b17">${n}</text>`; }
    const hand = (cls, len, w, tail) => `<path class="hand ${cls}" d="M${C - w / 2} ${C + tail} L${C - w * 0.28} ${C - len} L${C + w * 0.28} ${C - len} L${C + w / 2} ${C + tail}Z" fill="#1d1a17"/>`;
    return `<div class="obj clock"><svg width="176" height="176" viewBox="0 0 176 176">
      <defs>
        <radialGradient id="rim" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7a4a2c"/><stop offset=".5" stop-color="#3a1f10"/><stop offset="1" stop-color="#170b05"/></radialGradient>
        <radialGradient id="dial" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#f1ead2"/><stop offset="1" stop-color="#ddd3b4"/></radialGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <circle cx="${C}" cy="${C}" r="87" fill="url(#rim)"/>
      <circle cx="${C}" cy="${C}" r="85" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/><path d="M${C - 70} ${C - 40} A82 82 0 0 1 ${C + 20} ${C - 82}" fill="none" stroke="rgba(255,225,190,.45)" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="${C}" cy="${C}" r="79" fill="#1e110a"/>
      <circle cx="${C}" cy="${C}" r="77.5" fill="url(#dial)"/>
      <circle cx="${C}" cy="${C}" r="77.5" fill="none" stroke="rgba(60,35,15,.35)" stroke-width="4"/>
      ${dots}${nums}
      <text x="${C}" y="${C - 26}" text-anchor="middle" font-family="Georgia,serif" font-size="8.5" font-weight="bold" letter-spacing="1.2" fill="#2a2420">CURIOUS</text>
      <text x="${C}" y="${C + 32}" text-anchor="middle" font-family="Georgia,serif" font-size="5.5" letter-spacing="1" fill="#2a2420">QUARTZ</text>
      ${hand('hr', 40, 6.5, 9)}${hand('min', 58, 4.8, 10)}
      <g class="hand sec"><line x1="${C}" y1="${C + 16}" x2="${C}" y2="${C - 66}" stroke="#c6982f" stroke-width="1"/><circle cx="${C}" cy="${C + 13}" r="2.2" fill="#c6982f"/></g>
      <circle cx="${C}" cy="${C}" r="3.4" fill="#1d1a17"/><circle cx="${C}" cy="${C}" r="1.5" fill="#c6982f"/>
      <path d="M${C - 62} ${C - 38} A72 72 0 0 1 ${C + 30} ${C - 70} A80 80 0 0 0 ${C - 62} ${C - 38}Z" fill="url(#glass)"/>
      <circle cx="${C}" cy="${C}" r="77.5" fill="url(#glass)" opacity=".35"/>
    </svg></div>`;
  },
  cal: () => {
    const now = new Date();
    const wk = ['SUNDAY · 星期日', 'MONDAY · 星期一', 'TUESDAY · 星期二', 'WEDNESDAY · 星期三', 'THURSDAY · 星期四', 'FRIDAY · 星期五', 'SATURDAY · 星期六'][now.getDay()];
    const mo = now.toLocaleString('en', { month: 'long' }).toUpperCase();
    return `<div class="obj cal"><div class="nail"></div><div class="under u2"></div><div class="under u1"></div>
      <div class="bind"></div>
      <div class="page plans"><h5>${t('cal.plans')}</h5>
        <ul>${PLANS.map((p) => `<li class="${p.done ? 'done' : ''}">${L(p)}</li>`).join('')}</ul>
        <div class="restore" ${act('untear')}>${t('cal.restore')}</div></div>
      <div class="page today${torn ? ' torn' : ''}" tabindex="0" role="button">
        <div class="ctop"><span>${now.getFullYear()}</span><span>${mo} · ${now.getMonth() + 1}月</span></div>
        <div class="day">${String(now.getDate()).padStart(2, '0')}</div>
        <div class="week">${wk}</div>
        <div class="hint">${t('cal.hint')}</div></div></div>`;
  },
  pola: (i) => {
    const w = BOARD[i];
    return `<div class="obj pola hot" ${href('works.html?id=' + w.id)}><div class="tape"></div><div class="pimg" style="background:${w.art}"></div>
      <div class="pcap">${L(w.board)}<span>${w.board.sub}</span></div></div>`;
  },
  ktag: () => `<div class="obj ktag hot" ${href('works.html')}><b>${t('ktag.b')}</b><span>${t('ktag.s')}</span></div>`,
  notes: () => {
    const p = latestArticle;
    const key = latestState === 'loading' ? 'nb.loading' : latestState === 'error' ? 'nb.loadError' : 'nb.noPosts';
    const subtitle = p?.online ? esc(L(p.lede)) : L(p?.ex);
    return `<div class="obj notes hot${onlineArticles ? ' online-notes' : ''}" ${href(p ? 'blog.html?id=' + encodeURIComponent(p.id) : 'blog.html')}><div class="sheet s3"></div><div class="sheet s2"></div>
      <div class="sheet s1"><div class="lbl">${t(p ? 'blog.lbl' : 'nb.kick')}</div>
        <div class="ntitle">${p ? p.online ? esc(L(p)) : L(p.board) : t(key)}</div>
        ${p ? `<div class="date">${esc(p.date)} · ${t('blog.min', { n: Number(p.min) })}</div>` : ''}
        ${subtitle ? `<div class="ex">${subtitle}</div>` : ''}<div class="go">${t('blog.go')}</div></div>
      <div class="pin" style="left:112px;top:0;--pc:#2E5A88"></div></div>`;
  },
  env: () => {
    const now = new Date();
    return `<div class="obj env hot" ${href('mailbox.html')}><div class="in"><div class="flapline"></div>
      <div class="par">PAR AVION · 航空</div><div class="stamp"><div>CURIOUS<br>2026</div></div>
      <div class="pm">${now.getDate()} ${now.toLocaleString('en', { month: 'short' }).toUpperCase()}<br>${now.getFullYear()}<br>· HELLO ·</div>
      <div class="to">${t('env.to')}<span>${t('env.sub')}</span></div><div class="addr"></div></div>
    <div class="pin" style="left:136px;top:-4px;--pc:#D9A441"></div></div>`;
  },
  sn: (i) => {
    const n = guestNotes()[i];
    return `<div class="obj sn" ${href('guestbook.html')} style="background:${NOTE_COLORS[n.c] || NOTE_COLORS[0]}">${noteHTML(n)}<small>${noteWho(n)}</small><div class="pin" style="left:51px;top:-5px;--pc:#3B2A20"></div></div>`;
  },
  pad: () => `<div class="obj pad hot" ${href('guestbook.html')}><div class="p3"></div><div class="p2"></div><div class="p1"><b>+</b>${t('pad.t')}<span>${t('pad.s')}</span></div>
    <div class="pin" style="left:53px;top:-5px"></div></div>`,
};
const flip = () => `<div class="obj flip" ${act('lang')} aria-label="中文 / English"><div class="nail"></div><svg width="74" height="44"><path d="M37 6 L10 42 M37 6 L64 42" stroke="#6b5440" stroke-width="1.6" fill="none"/></svg>
  <div class="face"><b>${lang === 'zh' ? '中' : 'EN'}</b><span>${lang === 'zh' ? 'EN' : '中'} ↻</span></div></div>`;
const guide = () => `<div class="obj flip guide" ${act('howto')}><div class="nail"></div><svg width="84" height="44"><path d="M42 6 L18 42 M42 6 L66 42" stroke="#6b5440" stroke-width="1.6" fill="none"/></svg>
  <div class="face" style="left:6px;width:72px;height:74px"><b>?</b><span>HOW TO PLAY</span></div></div>`;

/* ---------- 三种布局（毛毡内坐标） ---------- */
const LO = {
  '1': { frame: [90, 80, 1420, 840], mark: [92, 40], flip: [1522, 96], guide: [1512, 780],
    peg: [30, 30, 380, 728],
    items: [['dymo', 490, 44, -2], ['badge', 62, 32, 0], ['shelf', 262, 150, 0], ['phones', 236, 470, -4], ['clock', 48, 568, 0],
      ['pola0', 470, 130, -4], ['pola1', 672, 118, 3], ['pola2', 486, 392, 2], ['pola3', 680, 404, -3], ['ktag', 540, 676, -2],
      ['notes', 892, 110, 2], ['env', 880, 476, -3], ['cal', 1146, 52, 0], ['sn0', 1132, 346, -5], ['sn1', 1238, 418, 4], ['sn2', 1162, 500, 3], ['pad', 1220, 612, -2]] },
  '2': { frame: [110, 90, 1380, 820], mark: [112, 46], flip: [1508, 104], guide: [1504, 768],
    panel: [884, 36, 458, 716],
    items: [['dymo', 44, 40, 0], ['badge', 70, 118, 0], ['phones', 318, 128, 0], ['clock', 328, 428, 0],
      ['pola0', 512, 110, 0], ['pola1', 700, 110, 0], ['pola2', 512, 404, 0], ['pola3', 700, 404, 0], ['ktag', 556, 690, 0],
      ['cal', 900, 66, 0], ['notes', 1100, 62, 1], ['env', 910, 382, -1], ['sn0', 1220, 384, -4], ['sn1', 924, 602, 3], ['sn2', 1062, 616, -3], ['pad', 1196, 600, 2]] },
  '3': { frame: [80, 70, 1420, 860], mark: [82, 30], flip: [1514, 90], guide: [1508, 790],
    peg: [996, 28, 346, 748], lamp: true,
    items: [['dymo', 46, 40, -3], ['pola0', 60, 120, -5], ['pola1', 258, 104, 3], ['pola2', 96, 388, 4], ['pola3', 300, 372, -2], ['ktag', 150, 654, 3],
      ['cal', 520, 56, 2], ['clock', 746, 64, 0], ['notes', 512, 372, -3], ['env', 740, 560, 4],
      ['sn0', 770, 286, -6], ['sn1', 866, 330, 5], ['pad', 790, 420, -3], ['sn2', 436, 668, -4],
      ['badge', 1032, 30, 0], ['shelf', 1196, 140, 0], ['phones', 1158, 470, 5]] },
}[v];

const place = (el, x, y, r) => { el.style.left = x + 'px'; el.style.top = y + 'px'; if (r) el.style.setProperty('--r', r + 'deg'); return el; };
const box = (cls, [x, y, w, h]) => $(`<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);

function render() {
  stage.innerHTML = '';
  stage.appendChild(place($(`<div class="site-mark">${t('site.mark')}</div>`), ...LO.mark));
  const fr = box('frame', LO.frame), felt = $(`<div class="felt"></div>`);
  fr.appendChild(felt); stage.appendChild(fr);
  if (LO.peg) felt.appendChild(box('peg', LO.peg));
  if (LO.panel) felt.appendChild(box('panel', LO.panel));
  for (const [k, x, y, r] of LO.items) {
    const m = k.match(/^([a-z]+)(\d?)$/);
    felt.appendChild(place($(T[m[1]](+m[2] || 0)), x, y, r));
  }
  felt.appendChild($(LO.lamp ? `<div class="lamp"></div>` : `<div class="softlight"></div>`));
  felt.appendChild($(`<div class="grain"></div>`));
  stage.appendChild(place($(flip()), ...LO.flip));
  stage.appendChild(place($(guide()), ...LO.guide));
  tick(true);
  bindCalendar();
}

/* ---------- 时钟：按当天累计秒数转，避免 59→0 时指针倒转 ---------- */
function tick(instant) {
  const n = new Date(), s = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds();
  const set = (cls, deg) => {
    const el = stage.querySelector('.clock .' + cls);
    if (!el) return;
    if (instant) { el.style.transition = 'none'; requestAnimationFrame(() => (el.style.transition = '')); }
    el.style.transform = `rotate(${deg}deg)`;
  };
  set('hr', s / 120); set('min', s / 10); set('sec', s * 6);
}
setInterval(() => tick(false), 1000);

/* ---------- 撕页台历：往下拖超过一段距离，或直接点一下，就撕掉 ---------- */
function bindCalendar() {
  const page = stage.querySelector('.cal .today');
  if (!page) return;
  let y0 = null, dy = 0;
  const scale = () => parseFloat(stage.style.getPropertyValue('--s')) || 1;
  const tear = () => { torn = true; page.style.transform = ''; page.classList.remove('dragging'); page.classList.add('torn'); };
  page.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; page.setPointerCapture(e.pointerId); page.classList.add('dragging'); });
  page.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, (e.clientY - y0) / scale());
    page.style.transform = `translateY(${dy * 0.35}px) rotate(${Math.min(dy * 0.06, 9)}deg)`;
  });
  page.addEventListener('pointerup', () => {
    if (y0 == null) return;
    y0 = null;
    if (dy > 40 || dy < 4) return tear();
    page.classList.remove('dragging'); page.style.transform = '';
  });
  page.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tear(); } });
}
ACT.untear = () => {
  torn = false;
  const page = stage.querySelector('.cal .today');
  page.classList.add('dragging');
  page.style.transform = 'translateY(-30px)'; page.style.opacity = '0';
  page.classList.remove('torn');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    page.classList.remove('dragging');
    page.style.transform = ''; page.style.opacity = '';
  }));
};

/* ---------- 耳机：点一下播放 / 暂停，放完自动下一首 ---------- */
const player = { audio: { volume: +(localStorage.getItem('board-volume') ?? 0.6), muted: localStorage.getItem('board-muted') === '1', currentTime: 0 }, i: 0, on: false };
function musicStateChanged(s) { player.on = s.on; player.i = s.i; player.audio.currentTime = s.time; player.audio.volume = s.volume; player.audio.muted = s.muted; syncPhones(); syncControls(); }
const VOL_STEPS = 5;

/* 标签里的控制：重播 / 下一首 / 静音 / 音量格 */
const controls = () => {
  const a = player.audio, lvl = a.muted ? 0 : Math.round(a.volume * VOL_STEPS);
  return `<span class="ctl">
    <b ${act('replay')} title="${t('phones.replay')}">↺</b>
    ${PLAYLIST.length > 1 ? `<b ${act('next')} title="${t('phones.next')}">⏭</b>` : ''}
    <b ${act('mute')} title="${t('phones.mute')}">${lvl ? '🔈' : '🔇'}</b>
    <span class="vol">${Array.from({ length: VOL_STEPS }, (_, k) =>
      `<i class="${k < lvl ? 'on' : ''}" ${act('vol', `data-v="${k + 1}" aria-label="${t('phones.vol')} ${k + 1}/${VOL_STEPS}"`)}></i>`).join('')}</span>
  </span>`;
};
function syncControls() {
  const ctl = stage.querySelector('.phones .ctl');
  if (ctl) ctl.outerHTML = controls();
}
function setVolume(v) {
  musicSend('volume', Math.min(1, Math.max(0, v)));
}
const song = () => PLAYLIST[player.i];
const npText = () => (player.on || player.audio.currentTime ? t('phones.np') + song().title + ' — ' + L(song().artist) : t('phones.idle'));
function syncPhones() {
  const el = stage.querySelector('.phones');
  if (!el) return;
  el.classList.toggle('playing', player.on);
  el.querySelector('.np .txt').textContent = npText();
}
function play() { musicSend('play'); }

ACT.music = () => { if (PLAYLIST.length) musicSend('toggle'); };
ACT.next = () => musicSend('next');
ACT.replay = () => musicSend('replay');
ACT.vol = (el) => setVolume(+el.dataset.v / VOL_STEPS);
ACT.mute = () => musicSend('mute');
/* 在耳机上滚轮也能调音量 */
stage.addEventListener('wheel', (e) => {
  if (!e.target.closest('.phones')) return;
  e.preventDefault();
  const a = player.audio, cur = a.muted ? 0 : a.volume;
  setVolume(Math.round((cur + (e.deltaY < 0 ? 1 : -1) / VOL_STEPS) * VOL_STEPS) / VOL_STEPS);
}, { passive: false });

ACT.howto = () => modal(`<h3>${t('howto.title')}</h3><ul>${t('howto.items').map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`);

RENDER = render;
render();

/* 更新随笔便签时保留墙面其他物件和当前焦点。 */
function refreshLatestArticle() {
  loadOnlineArticles((data) => {
    latestState = data.error ? 'error' : 'ready';
    latestArticle = data.posts?.[0] || null;
    const previous = stage.querySelector('.notes[data-href]');
    if (!previous) return;
    const replacement = $(T.notes());
    replacement.style.cssText = previous.style.cssText;
    const focused = previous === document.activeElement;
    previous.replaceWith(replacement);
    if (focused) replacement.focus();
  });
}
if (onlineArticles) {
  refreshLatestArticle();
  addEventListener('pageshow', e => { if (e.persisted) refreshLatestArticle(); });
}
