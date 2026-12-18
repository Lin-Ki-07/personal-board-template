/* ============ 随笔本：目录 / 文章 ============ */
const Q = new URLSearchParams(location.search);
const st = {
  id: Q.get('id')?.toLowerCase(),
  tag: Q.get('tag') || 'all',
};
let posts = onlineArticles ? [] : BLOG;
let articleState = onlineArticles ? 'loading' : 'ready';
let tagKeys = onlineArticles ? [] : Object.keys(BLOG_TAGS);
if (!onlineArticles && !tagKeys.includes(st.tag)) st.tag = 'all';
const selectedTag = () => tagKeys.includes(st.tag) ? st.tag : 'all';
const tagName = (g) => Object.hasOwn(BLOG_TAGS, g) ? L(BLOG_TAGS[g]) : g;
const ordinal = (p) => p.online ? String(posts.length - posts.indexOf(p)).padStart(3, '0') : p.id;
const postURL = (p) => 'blog.html?id=' + encodeURIComponent(p.id);

/* 把目录的筛选写回地址栏，刷新或分享时还原 */
function syncURL() {
  history.replaceState(null, '', location.pathname + (st.tag !== 'all' ? '?' + new URLSearchParams({ tag: st.tag }) : ''));
  syncOnlineArticleURL();
}

const titleText = (p) => (lang === 'zh' ? p.zh : p.en);
const title = (p) => esc(titleText(p));
const subtitle = (p) => esc(lang === 'zh' ? p.en : p.zh);
const tagChips = (p) => p.tags.map((g) => `<span class="chip">${esc(tagName(g))}</span>`).join('');
const minRead = (p) => t('blog.min', { n: Number(p.min) });
const lede = (p) => p.online ? esc(L(p.lede)) : L(p.lede);
const articleArt = (p, cls) => p.cover
  ? `<div class="${cls}"><img src="${esc(p.cover)}" alt=""></div>`
  : `<div class="${cls}" style="background:${p.art || ART.sky}"></div>`;

/* 摊开的线圈本：左页 + 线圈 + 右页 */
const book = (left, right) => `
  <div class="abs book">
    <div class="pg l">${left}</div>
    <div class="rings">${'<i></i>'.repeat(23)}</div>
    <div class="pg r">${right}</div>
  </div>`;

/* ---------- 目录 ---------- */
function renderList() {
  const active = selectedTag();
  const items = posts.filter((p) => active === 'all' || p.tags.includes(active));
  const counts = new Map();
  for (const post of posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  const latest = posts[0];
  document.title = (lang === 'zh' ? '随笔本' : 'Notebook') + ' — YOUR NAME';

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">NOTEBOOK</div>
  <div class="abs meta-line title-sub">${t('nb.sub')}</div>` + book(`
    <div class="kick">${t('nb.kick')}</div>
    <h1>${t('nb.h')}</h1>
    <p class="intro">${t('nb.intro')}</p>
    <div class="filters${onlineArticles ? ' online-filters' : ''}">${latest ? [null, ...tagKeys].map((g) => {
      const count = g === null ? posts.length : counts.get(g) || 0;
      return `<span class="chip${(g ?? 'all') === active ? ' on' : ''}${count ? '' : ' empty'}" ${count ? act('tag', `data-tag="${esc(g ?? 'all')}"`) : ''}>${g === null ? t('nb.all') : esc(tagName(g))}<small>${count}</small></span>`;
    }).join('') : ''}
    </div>
    ${latest ? `<div class="obj latest${latest.online ? ' online-latest' : ''}" ${href(postURL(latest))}>
      <div class="tape"></div>
      ${articleArt(latest, 'th')}
      <div class="txt">
        <div class="lbl">${t('nb.latest')}</div>
        <div class="lt">${title(latest)}</div>
        <div class="ld">${esc(latest.date)} · ${minRead(latest)}</div>
        <div class="lx">${lede(latest)}</div>
      </div>
      <div class="go">${t('blog.go')}</div>
    </div>
    <div class="hint">${t('nb.hint')}</div>` : ''}`, `
    <div class="toc-h"><span>${t('nb.toc')}</span><span>${t('nb.count', { n: posts.length })}</span></div>
    <div class="toc">${!items.length ? `<div class="empty-note" role="status">${t(latest ? 'nb.empty' : 'nb.noPosts')}</div>` : items.map((p, i) => `
      <div class="entry${p.online ? ' online-entry' : ''}" ${href(postURL(p))} style="animation-delay:${Math.min(i, 10) * 45}ms">
        <span class="no">No.${ordinal(p)}</span>
        <span class="et"><b>${title(p)}</b><em>${subtitle(p)}</em></span>
        <span class="ed">${esc(p.date)}<small>${p.tags.length ? p.tags.map((g) => esc(tagName(g))).join(' · ') + ' · ' : ''}${minRead(p)}</small></span>
      </div>`).join('')}
    </div>`);
}

ACT.tag = (el) => { st.tag = el.dataset.tag; syncURL(); renderList(); };

/* ---------- 文章 ---------- */
const block = (b) => typeof b === 'string' ? `<p>${b}</p>`
  : b.h ? `<h3>${b.h}</h3>`
  : b.q ? `<blockquote>${b.q}</blockquote>` : '';

function renderPost(raw) {
  const p = raw.online ? raw : postOf(raw);
  const i = posts.indexOf(raw), newer = posts[i - 1], older = posts[i + 1];
  const work = p.work && WORKS.find((w) => w.id === p.work);
  document.title = `${titleText(p)} — YOUR NAME`;

  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">No.${ordinal(raw)}</div>
  <div class="abs meta-line crumbs${p.online ? ' online-crumbs' : ''}"><a ${href('blog.html')}>${lang === 'zh' ? '随笔本' : 'Notebook'}</a> &nbsp;/&nbsp; ${title(p)}</div>` + book(`
    ${p.online ? '<div class="online-post-info">' : ''}
    <div class="kick">No.${ordinal(raw)} · ${esc(p.date)} · ${minRead(p)}</div>
    <h1 class="pt">${title(p)}</h1>
    <div class="psub">${subtitle(p)}</div>
    <div class="tags">${tagChips(p)}</div>
    <p class="lede">${lede(p)}</p>
    ${!p.online || p.cover ? `<div class="photo"><div class="tape"></div>${articleArt(p, 'img')}</div>` : ''}
    ${p.online ? '</div>' : `<div class="margin-note">${L(p.note)}</div>`}
    <div class="foot">
      <span ${href('blog.html')}>${t('nb.back')}</span>
      ${work ? `<span ${href('works.html?id=' + work.id)}>${t('nb.work')}<b>No.${work.id} ${lang === 'zh' ? work.zh : work.name}</b> →</span>` : ''}
    </div>`, `
    <div class="scroll">
      <div class="body${p.online ? ' online-body' : ''}">${p.online ? L(p.html) : L(p.body).map(block).join('')}</div>
      <div class="end">${t('nb.end')}</div>
    </div>
    <div class="nav">
      <span>${newer ? `<span ${href(postURL(newer))}>← <b>${title(newer)}</b></span>` : ''}</span>
      <span>${older ? `<span ${href(postURL(older))}><b>${title(older)}</b> →</span>` : ''}</span>
    </div>`);
}

function renderArticleState(key) {
  document.title = (lang === 'zh' ? '随笔本' : 'Notebook') + ' — YOUR NAME';
  stage.innerHTML = deskTop() + '<div class="obj abs dymo title-dymo">NOTEBOOK</div>'
    + book(`<div class="kick">${t('nb.kick')}</div><h1>${t('nb.h')}</h1><p class="intro">${t('nb.intro')}</p>`, `
      <div class="empty-note" role="status">${t(key)}</div>
      <div class="online-state-actions">
        ${key === 'nb.loadError' ? `<span class="chip" ${act('retryArticles')}>${t('nb.retry')}</span>` : ''}
        ${st.id ? `<span class="chip" ${href('blog.html')}>${t('nb.back')}</span>` : ''}
      </div>`);
}

function refreshArticles() {
  articleState = 'loading';
  render();
  loadOnlineArticles((data) => {
    articleState = data.error ? 'error' : 'ready';
    posts = data.posts || [];
    tagKeys = [...new Set(posts.flatMap(p => p.tags))].filter(tag => tag !== 'all');
    render();
  });
}
ACT.retryArticles = refreshArticles;

/* ---------- 入口 ---------- */
function render() {
  if (articleState === 'loading') return renderArticleState('nb.loading');
  if (articleState === 'error') return renderArticleState('nb.loadError');
  const p = st.id && posts.find((x) => x.id === st.id);
  if (p && (!p.online || p.html)) return renderPost(p);
  if (st.id && onlineArticles) return renderArticleState('nb.missing');
  st.id = null;
  renderList();
}
RENDER = render;
if (onlineArticles) {
  refreshArticles();
  addEventListener('pageshow', e => { if (e.persisted) refreshArticles(); });
} else render();
