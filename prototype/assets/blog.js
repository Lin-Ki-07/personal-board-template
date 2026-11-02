/* ============ 随笔本：目录 / 文章 ============ */
const Q = new URLSearchParams(location.search);
const st = {
  id: Q.get('id'),
  tag: BLOG_TAGS[Q.get('tag')] ? Q.get('tag') : 'all',
};

/* 把目录的筛选写回地址栏，刷新或分享时还原 */
function syncURL() {
  history.replaceState(null, '', location.pathname + (st.tag !== 'all' ? '?tag=' + st.tag : ''));
}

const title = (p) => (lang === 'zh' ? p.zh : p.en);
const subtitle = (p) => (lang === 'zh' ? p.en : p.zh);
const tagChips = (p) => p.tags.map((g) => `<span class="chip">${L(BLOG_TAGS[g])}</span>`).join('');
const minRead = (p) => t('blog.min', { n: p.min });

/* 摊开的线圈本：左页 + 线圈 + 右页 */
const book = (left, right) => `
  <div class="abs book">
    <div class="pg l">${left}</div>
    <div class="rings">${'<i></i>'.repeat(23)}</div>
    <div class="pg r">${right}</div>
  </div>`;

/* ---------- 目录 ---------- */
function renderList() {
  const items = BLOG.filter((p) => st.tag === 'all' || p.tags.includes(st.tag));
  const count = (g) => (g === 'all' ? BLOG.length : BLOG.filter((p) => p.tags.includes(g)).length);
  const latest = BLOG[0];
  document.title = (lang === 'zh' ? '随笔本' : 'Notebook') + ' — YOUR NAME';

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">NOTEBOOK</div>
  <div class="abs meta-line title-sub">${t('nb.sub')}</div>` + book(`
    <div class="kick">${t('nb.kick')}</div>
    <h1>${t('nb.h')}</h1>
    <p class="intro">${t('nb.intro')}</p>
    <div class="filters">${['all', ...Object.keys(BLOG_TAGS)].map((g) =>
      `<span class="chip${g === st.tag ? ' on' : ''}${count(g) ? '' : ' empty'}" ${act('tag', `data-tag="${g}"`)}>${g === 'all' ? t('nb.all') : L(BLOG_TAGS[g])}<small>${count(g)}</small></span>`).join('')}
    </div>
    <div class="obj latest" ${href('blog.html?id=' + latest.id)}>
      <div class="tape"></div>
      <div class="th" style="background:${latest.art}"></div>
      <div class="txt">
        <div class="lbl">${t('nb.latest')}</div>
        <div class="lt">${title(latest)}</div>
        <div class="ld">${latest.date} · ${minRead(latest)}</div>
        <div class="lx">${L(latest.lede)}</div>
      </div>
      <div class="go">${t('blog.go')}</div>
    </div>
    <div class="hint">${t('nb.hint')}</div>`, `
    <div class="toc-h"><span>${t('nb.toc')}</span><span>${t('nb.count', { n: BLOG.length })}</span></div>
    <div class="toc">${!items.length ? `<div class="empty-note">${t('nb.empty')}</div>` : items.map((p, i) => `
      <div class="entry" ${href('blog.html?id=' + p.id)} style="animation-delay:${i * 45}ms">
        <span class="no">No.${p.id}</span>
        <span class="et"><b>${title(p)}</b><em>${subtitle(p)}</em></span>
        <span class="ed">${p.date}<small>${p.tags.map((g) => L(BLOG_TAGS[g])).join(' · ')} · ${minRead(p)}</small></span>
      </div>`).join('')}
    </div>`);
}

ACT.tag = (el) => { st.tag = el.dataset.tag; syncURL(); renderList(); };

/* ---------- 文章 ---------- */
const block = (b) => typeof b === 'string' ? `<p>${b}</p>`
  : b.h ? `<h3>${b.h}</h3>`
  : b.q ? `<blockquote>${b.q}</blockquote>` : '';

function renderPost(raw) {
  const p = postOf(raw);
  const i = BLOG.indexOf(raw), newer = BLOG[i - 1], older = BLOG[i + 1];
  const work = p.work && WORKS.find((w) => w.id === p.work);
  document.title = `${title(p)} — YOUR NAME`;

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">No.${p.id}</div>
  <div class="abs meta-line crumbs"><a ${href('blog.html')}>${lang === 'zh' ? '随笔本' : 'Notebook'}</a> &nbsp;/&nbsp; ${title(p)}</div>` + book(`
    <div class="kick">No.${p.id} · ${p.date} · ${minRead(p)}</div>
    <h1 class="pt">${title(p)}</h1>
    <div class="psub">${subtitle(p)}</div>
    <div class="tags">${tagChips(p)}</div>
    <p class="lede">${L(p.lede)}</p>
    <div class="photo"><div class="tape"></div><div class="img" style="background:${p.art}"></div></div>
    <div class="margin-note">${L(p.note)}</div>
    <div class="foot">
      <span ${href('blog.html')}>${t('nb.back')}</span>
      ${work ? `<span ${href('works.html?id=' + work.id)}>${t('nb.work')}<b>No.${work.id} ${lang === 'zh' ? work.zh : work.name}</b> →</span>` : ''}
    </div>`, `
    <div class="scroll">
      <div class="body">${L(p.body).map(block).join('')}</div>
      <div class="end">${t('nb.end')}</div>
    </div>
    <div class="nav">
      <span>${newer ? `<span ${href('blog.html?id=' + newer.id)}>← <b>${title(newer)}</b></span>` : ''}</span>
      <span>${older ? `<span ${href('blog.html?id=' + older.id)}><b>${title(older)}</b> →</span>` : ''}</span>
    </div>`);
}

/* ---------- 入口 ---------- */
function render() {
  const p = st.id && BLOG.find((x) => x.id === st.id);
  if (p) return renderPost(p);
  st.id = null;
  renderList();
}
RENDER = render;
render();
