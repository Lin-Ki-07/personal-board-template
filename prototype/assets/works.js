/* ============ 作品档案：列表 / 详情 ============ */
const Q = new URLSearchParams(location.search);
const PER_PAGE = 8;
const st = {
  id: Q.get('id'),
  cat: CATS[Q.get('cat')] ? Q.get('cat') : 'all',
  view: Q.get('view') === 'list' ? 'list' : 'card',
  page: Math.max(1, +Q.get('page') || 1),
  proc: 0,   // 详情页「过程」看到第几张
};

/* 把列表状态写回地址栏，刷新或分享时还原 */
function syncURL() {
  const p = new URLSearchParams();
  if (st.cat !== 'all') p.set('cat', st.cat);
  if (st.view === 'list') p.set('view', 'list');
  if (st.page > 1) p.set('page', st.page);
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
}
const listURL = (cat) => 'works.html' + (cat && cat !== 'all' ? '?cat=' + cat : '');


const catName = (c) => (c === 'all' ? t('tab.all') : L(CATS[c]));
const title = (w) => (lang === 'zh' ? w.zh : w.name);
const subtitle = (w) => (lang === 'zh' ? w.en : w.zh);

/* ---------- 列表 ---------- */
function renderList() {
  const items = WORKS.filter((w) => st.cat === 'all' || w.cat === st.cat);
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  st.page = Math.min(st.page, pages);
  const count = (c) => (c === 'all' ? WORKS.length : WORKS.filter((w) => w.cat === c).length);

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">WORKS ARCHIVE</div>
  <div class="abs meta-line title-sub">${t('works.sub')}</div>
  <div class="abs meta-line" style="right:64px;top:132px">${t('works.meta', { n: WORKS.length, d: SITE.updated })}</div>
  <div class="abs folder">
    <div class="tabs">${['all', ...Object.keys(CATS)].map((c) =>
      `<div class="tab${c === st.cat ? ' on' : ''}${count(c) ? '' : ' empty'}" ${act('cat', `data-cat="${c}"`)}>${catName(c)}<small>${count(c)}</small></div>`).join('')}
    </div>
    <div class="view">
      <span class="${st.view === 'card' ? 'on' : ''}" ${act('view', 'data-v="card"')}>${t('view.card')}</span>
      <span class="${st.view === 'list' ? 'on' : ''}" ${act('view', 'data-v="list"')}>${t('view.list')}</span>
    </div>
    <div class="body kraft-n">${!items.length ? `<div class="empty-note">${t('empty')}</div>`
      : st.view === 'list' ? ledger(items) : cards(items, pages)}</div>
  </div>`;
}

function stampOf(w) { return w.stamp ? L(w.stamp) : ''; }

function cards(items, pages) {
  const shown = items.slice((st.page - 1) * PER_PAGE, st.page * PER_PAGE);
  const pos = (i) => [66 + (i % 4) * 352, 50 + Math.floor(i / 4) * 336];
  return shown.map((w, i) => {
    const [x, y] = pos(i);
    return `<div class="obj file" ${href('works.html?id=' + w.id)} style="left:${x}px;top:${y}px;--r:${w.tilt}deg;animation-delay:${i * 50}ms">
      <div class="ftab">No.${w.id}</div><div class="fbody"></div>
      <div class="clipr" style="left:262px;top:22px"></div>
      <div class="shot" style="background:${w.art}"></div>
      ${w.stamp ? `<div class="stamp" style="left:216px;top:220px">${stampOf(w)}</div>` : ''}
      <div class="ttl">${title(w)}</div><div class="en">${subtitle(w)}</div>
      <div class="foot"><span>${w.year}</span><span>[ ${L(CATS[w.cat])} ]</span></div>
      <div class="hint">${t('file.open')}</div>
    </div>`;
  }).join('') + (pages > 1 ? `<div class="pager">
      <span class="${st.page === 1 ? 'off' : ''}" ${st.page > 1 ? act('page', `data-p="${st.page - 1}"`) : ''}>←</span>
      ${Array.from({ length: pages }, (_, i) => i + 1).map((p) =>
        `<span class="${p === st.page ? 'on' : ''}" ${p === st.page ? '' : act('page', `data-p="${p}"`)}>${p}</span>`).join('')}
      <span class="${st.page === pages ? 'off' : ''}" ${st.page < pages ? act('page', `data-p="${st.page + 1}"`) : ''}>→</span>
    </div>` : '');
}

function ledger(items) {
  return `<div class="ledger">
    <div class="lrow head"><span>${t('ledger.no')}</span><span></span><span>${t('ledger.title')}</span><span></span><span>${t('ledger.year')}</span><span>${t('ledger.cat')}</span><span></span></div>
    ${items.map((w) => `<div class="lrow" ${href('works.html?id=' + w.id)}>
      <span>No.${w.id}</span><span class="th" style="background:${w.art}"></span>
      <span><b>${title(w)}</b></span><span class="en">${subtitle(w)}</span>
      <span>${w.year}</span><span>[ ${L(CATS[w.cat])} ]</span>
      <span>${w.stamp ? `<span class="stamp st">${stampOf(w)}</span>` : `<span class="go">${t('file.open')}</span>`}</span>
    </div>`).join('')}
  </div>`;
}

ACT.cat = (el) => { st.cat = el.dataset.cat; st.page = 1; syncURL(); renderList(); };
ACT.view = (el) => { st.view = el.dataset.v; st.page = 1; syncURL(); renderList(); };
ACT.page = (el) => { st.page = +el.dataset.p; syncURL(); renderList(); };

/* ---------- 详情 ---------- */
const VISIBLE_STEPS = 3;

function renderDetail(w) {
  const d = detailOf(w);
  const i = WORKS.indexOf(w), newer = WORKS[i - 1], older = WORKS[i + 1];
  const steps = d.steps, maxProc = Math.max(0, steps.length - VISIBLE_STEPS);
  st.proc = Math.min(st.proc, maxProc);
  const cat = CATS[w.cat];
  const row = (k, val, cn) => `<div class="row${cn ? ' cn' : ''}"><b>${t('row.' + k)}</b><span>${val}</span></div>`;
  document.title = `No.${w.id} ${title(w)} — YOUR NAME`;

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">FILE No.${w.id}</div>
  <div class="abs meta-line crumbs"><a ${href('works.html')}>${t('crumb.works')}</a> &nbsp;/&nbsp; <a ${href(listURL(w.cat))}>${L(cat)}</a> &nbsp;/&nbsp; ${title(w)}</div>
  <div class="abs dossier">
    <div class="obj cover kraft-n">
      <div class="ctab">No.${w.id} · ${L(cat)}</div>
      <div class="obj pcard">
        <h4>${t('card.h')}</h4>
        ${row('no', w.id)}
        ${row('name', title(w), lang === 'zh')}
        ${row('date', d.date)}
        ${row('role', L(d.role), lang === 'zh')}
        ${row('tools', d.tools)}
        ${row('status', L(d.status), lang === 'zh')}
        ${row('link', d.link ? `<a href="${d.link}" target="_blank" rel="noopener">${t('link.go')}</a>` : '—')}
      </div>
      <div class="stamp" style="left:270px;top:400px;font-size:15px;transform:rotate(-14deg)">${d.stamp}</div>
      <div class="tagline">${d.tags.map((g) => `<span class="chip">${L(g)}</span>`).join('')}</div>
      <div class="quote">${L(d.quote)}</div>
    </div>
    <div class="obj sheet">
      <div class="scroll">
        <div class="top">
          <div class="kick">FILE No.${w.id} · ${cat.full}</div>
          <h1>${w.name}</h1>
          <h2>${w.zh}</h2>
          <p class="lede">${L(d.lede)}</p>
          <div class="hero" style="background:${w.art}"></div>
          <div class="tape"></div>
        </div>
        <div class="sec">${t('sec.process')}
          <span class="pg"><i class="${st.proc ? '' : 'off'}" ${act('proc', 'data-d="-1"')}>←</i>
            <em>${st.proc + 1}–${Math.min(st.proc + VISIBLE_STEPS, steps.length)} / ${steps.length}</em>
            <i class="${st.proc < maxProc ? '' : 'off'}" ${act('proc', 'data-d="1"')}>→</i></span></div>
        <div class="procs"><div class="track" style="transform:translateX(${-st.proc * 320}px)">
          ${steps.map((s, k) => `<div class="proc"><div class="img" style="background:${s.art}"></div>
            <div class="cap"><b>${String(k + 1).padStart(2, '0')} ${lang === 'zh' ? s.zh : s.en}</b>${lang === 'zh' ? s.en : s.zh}</div></div>`).join('')}
        </div></div>
        <div class="sec">${t('sec.notes')}</div>
        <div class="notes">${L(d.notes).map((p) => `<p>${p}</p>`).join('')}</div>
        <div class="eof">${t('eof')}</div>
      </div>
      <div class="nav">
        <span>${newer ? `<span ${href('works.html?id=' + newer.id)}>← No.${newer.id} <b>${title(newer)}</b></span>` : ''}</span>
        <span class="mid" ${act('scroll')}>${t('nav.down')}</span>
        <span>${older ? `<span ${href('works.html?id=' + older.id)}><b>${title(older)}</b> No.${older.id} →</span>` : ''}</span>
      </div>
    </div>
    <div class="clipr"></div>
  </div>`;

  const sc = stage.querySelector('.sheet .scroll'), mid = stage.querySelector('.nav .mid');
  sc.addEventListener('scroll', () => {
    mid.textContent = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 20 ? t('nav.top') : t('nav.down');
  });
}

/* 过程图左右翻：只移动轨道，不重绘整页 */
ACT.proc = (el) => {
  const w = WORKS.find((x) => x.id === st.id);
  const n = detailOf(w).steps.length, max = Math.max(0, n - VISIBLE_STEPS);
  st.proc = Math.max(0, Math.min(max, st.proc + +el.dataset.d));
  stage.querySelector('.track').style.transform = `translateX(${-st.proc * 320}px)`;
  stage.querySelector('.sec .pg em').textContent = `${st.proc + 1}–${Math.min(st.proc + VISIBLE_STEPS, n)} / ${n}`;
  const [prev, next] = stage.querySelectorAll('.sec .pg i');
  prev.classList.toggle('off', st.proc === 0);
  next.classList.toggle('off', st.proc >= max);
};
ACT.scroll = () => {
  const sc = stage.querySelector('.sheet .scroll');
  sc.scrollTo({ top: sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 20 ? 0 : sc.scrollHeight });
};

/* ---------- 入口 ---------- */
function render() {
  const w = st.id && WORKS.find((x) => x.id === st.id);
  if (w) return renderDetail(w);
  st.id = null;
  document.title = 'Works Archive — YOUR NAME';
  renderList();
}
RENDER = render;
render();
