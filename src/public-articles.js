import { projectUrl, key } from './supabase-config.js';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const imageName = /^[0-9a-f-]+\.(?:jpg|jpeg|png|webp|gif)$/;
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const summaryFields = 'id,title_zh,title_en,summary_zh,summary_en,tags,reading_minutes,published_at';

async function request(path, signal) {
  const response = await fetch(projectUrl + path, {
    headers: { apikey: key, Authorization: 'Bearer ' + key }, credentials: 'omit', cache: 'no-store', signal,
  });
  if (!response.ok) throw new Error('Article request failed');
  return response;
}

async function publishedRows(select, params, signal) {
  const query = new URLSearchParams({ select, status: 'eq.published', ...params });
  return (await request('/rest/v1/board_articles?' + query, signal)).json();
}

async function coverPath(id, signal) {
  try {
    const query = new URLSearchParams({ select: 'object_path', article_id: 'eq.' + id, is_cover: 'eq.true', limit: '1' });
    const rows = await (await request('/rest/v1/board_article_images?' + query, signal)).json();
    return rows[0]?.object_path;
  } catch {
    return undefined;
  }
}

async function articleImage(id, path, { signal, imageUrls }) {
  if (typeof path !== 'string' || !path.startsWith(id + '/') || !imageName.test(path.slice(id.length + 1))) return null;
  try {
    const response = await request('/storage/v1/object/board-article-images/' + path, signal);
    const blob = await response.blob();
    if (signal.aborted || !imageTypes.has(blob.type)) return null;
    const url = URL.createObjectURL(blob);
    imageUrls.add(url);
    return url;
  } catch {
    return null;
  }
}

function summary(row) {
  return {
    id: row.id,
    zh: row.title_zh, en: row.title_en,
    lede: { zh: row.summary_zh, en: row.summary_en },
    tags: [...new Set(row.tags.map(tag => tag.trim()).filter(Boolean))],
    date: row.published_at.slice(0, 10).replaceAll('-', '.'),
    min: row.reading_minutes,
    online: true,
  };
}

async function articleDetail(id, cover, requestState) {
  const { signal } = requestState;
  const rows = await publishedRows('body_zh,body_en', { id: 'eq.' + id, limit: '1' }, signal);
  if (!rows.length) return null;
  const { referencedArticleImages, renderMarkdown } = await import('./article-markdown.js');
  const body = rows[0];
  const paths = referencedArticleImages(body.body_zh, body.body_en);
  const imageUrls = Object.fromEntries(await Promise.all(paths.map(async path => [path, await articleImage(id, path, requestState)])));
  return {
    cover: imageUrls[cover] || await articleImage(id, cover, requestState),
    html: { zh: renderMarkdown(body.body_zh, imageUrls), en: renderMarkdown(body.body_en, imageUrls) },
  };
}

export async function readPublicArticles(view, id, requestState) {
  const { signal } = requestState;
  if (view === 'home') {
    const rows = await publishedRows(summaryFields, { order: 'published_at.desc,id.asc', limit: '1' }, signal);
    return { posts: rows.map(summary) };
  }
  const rows = [];
  // 游标按唯一 ID 前进，即使数据库调低了每页上限也能读完目录。
  let after;
  while (true) {
    const params = { order: 'id.asc', limit: '100' };
    if (after) params.id = 'gt.' + after;
    const batch = await publishedRows(summaryFields, params, signal);
    if (!batch.length) break;
    rows.push(...batch);
    after = batch.at(-1).id;
  }
  const posts = rows.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at)).map(summary);
  const current = typeof id === 'string' && uuid.test(id) && posts.find(post => post.id === id.toLowerCase());
  if (current) {
    const cover = await coverPath(current.id, signal);
    const detail = await articleDetail(current.id, cover, requestState);
    if (detail) Object.assign(current, detail);
  } else if (!id && posts.length) {
    const latest = posts[0];
    latest.cover = await articleImage(latest.id, await coverPath(latest.id, signal), requestState);
  }
  return { posts };
}
