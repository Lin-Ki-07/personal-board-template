<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { supabase } from './supabase.js';
import './article-list.css';

const props = defineProps({ language: { type: String, required: true } });
const copy = {
  zh: {
    notebook: '随笔本', add: '新建文章', edit: '编辑',
    all: '全部', draft: '草稿', published: '已发布', filters: '按状态筛选',
    title: '标题', status: '状态', updated: '更新时间', actions: '操作', untitled: '无标题',
    loading: '正在加载文章…', loadFailed: '文章加载失败', loadHint: '检查网络后重试。', retry: '重新加载',
    empty: '还没有文章', emptyDraft: '暂无草稿', emptyPublished: '暂无已发布文章',
    total: (count) => `共 ${count} 篇文章`,
    pages: (page, total) => `第 ${page} / ${total} 页`,
    pagination: '文章列表分页', previous: '上一页', next: '下一页',
    remove: '删除', removeLabel: (title) => `删除「${title}」`,
    confirmTitle: '删除这篇文章？', confirmNote: '此操作无法撤销。',
    cancel: '取消', confirm: '确认删除', removing: '正在删除…',
    removed: '文章已删除。', removeFailed: '无法确认删除结果。请重新加载列表后再试。',
  },
  en: {
    notebook: 'Notebook', add: 'New article', edit: 'Edit',
    all: 'All', draft: 'Draft', published: 'Published', filters: 'Filter by status',
    title: 'Title', status: 'Status', updated: 'Last updated', actions: 'Actions', untitled: 'Untitled',
    loading: 'Loading articles…', loadFailed: 'Could not load articles', loadHint: 'Check your connection and try again.', retry: 'Reload articles',
    empty: 'No articles yet', emptyDraft: 'No drafts', emptyPublished: 'No published articles',
    total: (label, count) => `${label} ${count === 1 ? 'article' : 'articles'}`,
    pages: (page, total) => `Page ${page} of ${total}`,
    pagination: 'Article list pagination', previous: 'Previous', next: 'Next',
    remove: 'Delete', removeLabel: (title) => `Delete “${title}”`,
    confirmTitle: 'Delete this article?', confirmNote: 'This action cannot be undone.',
    cancel: 'Cancel', confirm: 'Delete article', removing: 'Deleting…',
    removed: 'Article deleted.', removeFailed: 'Could not confirm the deletion. Reload the list and try again.',
  },
};
const t = computed(() => copy[props.language]);
const filters = ['all', 'draft', 'published'];
const emptyMessage = { all: 'empty', draft: 'emptyDraft', published: 'emptyPublished' };
const batchSize = 200;
const pageSize = 12;
const controller = new AbortController();
const articles = ref([]);
const loading = ref(true);
const loadFailed = ref(false);
const selected = ref('all');
const page = ref(1);
const counts = computed(() => {
  const draft = articles.value.filter(article => article.status === 'draft').length;
  return { all: articles.value.length, draft, published: articles.value.length - draft };
});
const filtered = computed(() => selected.value === 'all'
  ? articles.value
  : articles.value.filter(article => article.status === selected.value));
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)));
const visibleArticles = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));
const countFormat = computed(() => new Intl.NumberFormat(props.language === 'zh' ? 'zh-CN' : 'en'));
const totalLabel = computed(() => t.value.total(countFormat.value.format(filtered.value.length), filtered.value.length));
const titleFields = computed(() => props.language === 'zh'
  ? ['title_zh', 'title_en']
  : ['title_en', 'title_zh']);
const titleLanguages = { title_zh: 'zh-CN', title_en: 'en' };

const listHeading = ref(null);
const dialog = ref(null);
const deleteTarget = ref(null);
const deleting = ref(false);
const deleteFailed = ref(false);
const deleted = ref(false);

// 分批读取列表所需字段，避免接口的单次行数上限截断结果。
async function loadArticles() {
  loading.value = true;
  loadFailed.value = false;
  deleted.value = false;
  try {
    const rows = [];
    let lastId;
    while (true) {
      let query = supabase.from('board_articles')
        .select('id,title_zh,title_en,status,updated_at', { count: 'exact' })
        .order('id').limit(batchSize).abortSignal(controller.signal);
      if (lastId) query = query.gt('id', lastId);
      const { data, error, count } = await query;
      if (error) throw error;
      rows.push(...data);
      if (!data.length || data.length >= count) break;
      lastId = data.at(-1).id;
    }
    articles.value = rows.sort((left, right) => Date.parse(right.updated_at) - Date.parse(left.updated_at));
    page.value = Math.min(page.value, pageCount.value);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

function selectFilter(filter) {
  selected.value = filter;
  page.value = 1;
  deleted.value = false;
}

async function changePage(offset) {
  page.value += offset;
  await nextTick();
  listHeading.value?.focus();
}

function articleTitles(article) {
  const titles = titleFields.value.flatMap(field => {
    const text = article[field].trim();
    return text ? [{ text, lang: titleLanguages[field] }] : [];
  });
  return titles.length ? titles : [{ text: t.value.untitled }];
}

function formatDate(value) {
  return new Date(value).toISOString().slice(0, 10).replaceAll('-', '.');
}

// 只在数据库确认删除了对应记录后移除列表项。
function askToDelete(article) {
  deleteTarget.value = article;
  deleteFailed.value = false;
  deleted.value = false;
  dialog.value.showModal();
}

async function deleteArticle() {
  if (!deleteTarget.value || deleting.value) return;
  const { id, updated_at } = deleteTarget.value;
  deleting.value = true;
  deleteFailed.value = false;
  try {
    const { data, error } = await supabase.from('board_articles')
      .delete().eq('id', id).eq('updated_at', updated_at).select('id').maybeSingle();
    if (error || data?.id !== id) {
      deleteFailed.value = true;
      return;
    }
    dialog.value?.close();
    articles.value = articles.value.filter(article => article.id !== id);
    page.value = Math.min(page.value, pageCount.value);
    deleted.value = true;
    await nextTick();
    listHeading.value?.focus();
  } catch {
    deleteFailed.value = true;
  } finally {
    deleting.value = false;
  }
}

function reloadAfterDeleteError() {
  dialog.value.close();
  reloadArticles();
}

function reloadArticles() {
  listHeading.value?.focus();
  void loadArticles();
}

onMounted(loadArticles);
onUnmounted(() => controller.abort());
</script>

<template>
  <section class="dashboard-cover" aria-labelledby="article-list-title">
    <div class="dashboard-paper article-paper">
      <header class="article-toolbar">
        <h2 id="article-list-title" ref="listHeading" tabindex="-1">{{ t.notebook }}</h2>
        <a class="article-editor-action article-primary" href="#articles/new"><span aria-hidden="true">＋</span> {{ t.add }}</a>
        <div class="article-filters" role="group" :aria-label="t.filters">
          <button v-for="filter in filters" :key="filter" type="button" :aria-pressed="selected === filter"
            :disabled="loading || loadFailed" @click="selectFilter(filter)">
            {{ t[filter] }}<template v-if="!loading && !loadFailed"> · {{ countFormat.format(counts[filter]) }}</template>
          </button>
        </div>
      </header>

      <p v-if="loading" class="article-list-state" role="status">{{ t.loading }}</p>
      <div v-else-if="loadFailed" class="article-list-state">
        <div role="alert">
          <h3>{{ t.loadFailed }}</h3>
          <p>{{ t.loadHint }}</p>
        </div>
        <button class="article-primary" type="button" @click="reloadArticles">{{ t.retry }}</button>
      </div>
      <p v-else-if="!visibleArticles.length" class="article-list-state" role="status">{{ t[emptyMessage[selected]] }}</p>
      <template v-else>
        <div class="article-table-wrap">
          <table class="article-table" role="table" aria-labelledby="article-list-title">
            <colgroup><col class="article-title-col"><col class="article-status-col"><col class="article-date-col"><col></colgroup>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">{{ t.title }}</th>
                <th scope="col" role="columnheader">{{ t.status }}</th>
                <th scope="col" role="columnheader">{{ t.updated }}</th>
                <th scope="col" role="columnheader">{{ t.actions }}</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr v-for="article in visibleArticles" :key="article.id" role="row">
                <th class="article-titles" scope="row" role="rowheader">
                  <span v-for="title in articleTitles(article)" :key="title.lang" :lang="title.lang">{{ title.text }}</span>
                </th>
                <td role="cell"><span class="article-status" :class="`article-status--${article.status}`">{{ t[article.status] }}</span></td>
                <td class="article-date" role="cell"><time :datetime="article.updated_at">{{ formatDate(article.updated_at) }}</time></td>
                <td role="cell">
                  <div class="article-row-actions">
                    <a class="article-secondary" :href="'#articles/' + article.id">{{ t.edit }}</a>
                    <button class="article-delete" type="button" :aria-label="t.removeLabel(articleTitles(article)[0].text)"
                      @click="askToDelete(article)">{{ t.remove }}</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="article-footer">
          <p aria-live="polite">{{ totalLabel }}</p>
          <nav v-if="pageCount > 1" :aria-label="t.pagination" class="article-pages">
            <button class="article-secondary" type="button" :disabled="page === 1" @click="changePage(-1)">{{ t.previous }}</button>
            <span aria-live="polite">{{ t.pages(page, pageCount) }}</span>
            <button class="article-secondary" type="button" :disabled="page === pageCount" @click="changePage(1)">{{ t.next }}</button>
          </nav>
        </footer>
      </template>
      <p class="article-feedback" role="status">{{ deleted ? t.removed : '' }}</p>
    </div>

    <dialog ref="dialog" class="article-dialog" aria-labelledby="article-confirm-title" aria-describedby="article-confirm-note"
      @cancel="deleting && $event.preventDefault()">
      <div class="article-dialog-paper">
        <h3 id="article-confirm-title">{{ t.confirmTitle }}</h3>
        <p v-if="deleteTarget" class="article-dialog-title" :lang="articleTitles(deleteTarget)[0].lang">{{ articleTitles(deleteTarget)[0].text }}</p>
        <p id="article-confirm-note">{{ t.confirmNote }}</p>
        <p v-if="deleteFailed" class="login-error" role="alert">{{ t.removeFailed }}</p>
        <div class="article-dialog-actions">
          <form method="dialog"><button class="article-secondary" type="submit" :disabled="deleting" autofocus>{{ t.cancel }}</button></form>
          <button v-if="deleteFailed" class="article-primary" type="button" @click="reloadAfterDeleteError">{{ t.retry }}</button>
          <button v-else class="article-primary" type="button" :disabled="deleting" @click="deleteArticle">{{ deleting ? t.removing : t.confirm }}</button>
        </div>
      </div>
    </dialog>
  </section>
</template>
