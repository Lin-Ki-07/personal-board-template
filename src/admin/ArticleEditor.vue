<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { supabase } from './supabase.js';
import { editorCopy } from './article-editor-copy.js';
import { renderMarkdown, referencedArticleImages } from '../article-markdown.js';
import { articleImageError, articleImageTypes, newArticleImagePath, uploadArticleImage } from './article-images.js';
import { useArticleImagePreviews } from './use-article-image-previews.js';
import './article-editor.css';

const props = defineProps({
  language: { type: String, required: true },
  articleId: { type: String, required: true },
  signingOut: Boolean,
});
const emit = defineEmits(['created']);
const t = computed(() => editorCopy[props.language]);
const languages = { zh: '中文', en: 'English' };
const languageTags = { zh: 'zh-CN', en: 'en' };
const modes = ['edit', 'split', 'preview'];
const tools = ['heading', 'bold', 'italic', 'list', 'quote', 'code', 'link'];
const fields = 'id,title_zh,title_en,body_zh,body_en,summary_zh,summary_en,tags,reading_minutes,status,published_at,updated_at';
const fence = '```';
const emptyForm = () => ({
  title_zh: '', title_en: '', body_zh: '', body_en: '',
  summary_zh: '', summary_en: '', tags: '', reading_minutes: 1,
});
function toForm(article) {
  const { title_zh, title_en, body_zh, body_en, summary_zh, summary_en, tags, reading_minutes } = article;
  return { title_zh, title_en, body_zh, body_en, summary_zh, summary_en, tags: tags.join('\n'), reading_minutes };
}

function matchesSavedArticle(article, payload) {
  if (!article) return false;
  const { published_at, ...values } = payload;
  const sameDate = article.published_at === published_at || Date.parse(article.published_at) === Date.parse(published_at);
  return sameDate && Object.keys(values).every(key => JSON.stringify(article[key]) === JSON.stringify(values[key]));
}

const article = ref(null);
const form = ref(emptyForm());
const savedForm = ref(JSON.stringify(form.value));
const contentLanguage = ref(props.language);
const mode = ref('split');
const helpOpen = ref(true);
const bodyInput = ref(null);
const fileInput = ref(null);
const titleInput = ref(null);
const helpButton = ref(null);
const dialog = ref(null);
const pendingAction = ref('');
const loading = ref(false);
const saving = ref(false);
const uploading = ref(false);
const uploadError = ref('');
const loadError = ref('');
const error = ref('');
const result = ref('');
let loadController;
let newId;
let firstPublishedAt;
let disposed = false;

const dirty = computed(() => JSON.stringify(form.value) !== savedForm.value);
const locked = computed(() => saving.value || uploading.value || props.signingOut);
const published = computed(() => article.value?.status === 'published');
const titleKey = computed(() => 'title_' + contentLanguage.value);
const bodyKey = computed(() => 'body_' + contentLanguage.value);
const summaryKey = computed(() => 'summary_' + contentLanguage.value);
const imagePaths = computed(() => referencedArticleImages(form.value.body_zh, form.value.body_en));
const currentImagePaths = computed(() => mode.value === 'edit' ? [] : referencedArticleImages(form.value[bodyKey.value]));
const { imageUrls, previewFailed, canRetry, useLocalImage, retryPreviews } = useArticleImagePreviews(article, imagePaths, currentImagePaths);
const preview = computed(() => renderMarkdown(form.value[bodyKey.value], imageUrls));
const contentCopy = computed(() => editorCopy[contentLanguage.value]);
const helpExamples = computed(() => ({
  heading: '## ' + contentCopy.value.example,
  bold: '**' + contentCopy.value.bold + '**  *' + contentCopy.value.italic + '*',
  list: '- ' + contentCopy.value.example,
  quote: '> ' + contentCopy.value.example,
  code: fence,
  link: '[' + contentCopy.value.linkText + '](https://…)',
  image: '![' + contentCopy.value.imageText + '](https://…)',
}));

function resetEditor(value = null) {
  article.value = value;
  form.value = value ? toForm(value) : emptyForm();
  savedForm.value = JSON.stringify(form.value);
}

async function loadArticle(id) {
  loadController?.abort();
  loadError.value = error.value = uploadError.value = result.value = '';
  resetEditor();
  newId = undefined;
  firstPublishedAt = undefined;
  if (id === 'new') {
    loading.value = false;
    return;
  }
  const controller = new AbortController();
  loadController = controller;
  loading.value = true;
  try {
    const { data, error: failure } = await supabase.from('board_articles')
      .select(fields).eq('id', id).abortSignal(controller.signal).maybeSingle();
    if (controller.signal.aborted) return;
    if (failure) loadError.value = 'loadFailed';
    else if (!data) loadError.value = 'missing';
    else resetEditor(data);
  } catch {
    if (!controller.signal.aborted) loadError.value = 'loadFailed';
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}

watch(() => props.articleId, id => {
  if (id !== article.value?.id) void loadArticle(id);
}, { immediate: true });
watch(dirty, value => {
  if (value) result.value = '';
});

function canLeave() {
  return !locked.value && (!dirty.value || window.confirm(t.value.leave));
}
function warnBeforeUnload(event) {
  event.preventDefault();
  event.returnValue = '';
}
watch(() => dirty.value || saving.value || uploading.value, warn => {
  if (warn) window.addEventListener('beforeunload', warnBeforeUnload);
  else window.removeEventListener('beforeunload', warnBeforeUnload);
});
onUnmounted(() => {
  disposed = true;
  loadController?.abort();
  window.removeEventListener('beforeunload', warnBeforeUnload);
});
defineExpose({ canLeave });

function closeHelp() {
  helpOpen.value = false;
  helpButton.value?.focus();
}

function chooseImage() {
  uploadError.value = '';
  fileInput.value.click();
}

async function insertMarkdown(tool) {
  if (mode.value === 'preview') mode.value = 'split';
  await nextTick();
  const input = bodyInput.value;
  if (!input || locked.value) return;
  const source = input.value;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const picked = source.slice(start, end);
  const example = picked || (tool === 'link' ? contentCopy.value.linkText : contentCopy.value.example);
  const options = {
    heading: ['## ', '', true],
    bold: ['**', '**', false],
    italic: ['*', '*', false],
    list: ['- ', '', true],
    quote: ['> ', '', true],
    code: [fence + '\n', '\n' + fence, true],
    link: ['[', '](https://example.com)', false],
  };
  const [prefix, suffix, block] = options[tool];
  const lineStart = block && start > 0 && source[start - 1] !== '\n' ? '\n' : '';
  const lineEnd = block && end < source.length && source[end] !== '\n' ? '\n' : '';
  const text = ['list', 'quote'].includes(tool) ? example.replaceAll('\n', '\n' + prefix) : example;
  const insertion = lineStart + prefix + text + suffix + lineEnd;
  input.setRangeText(insertion, start, end);
  form.value[bodyKey.value] = input.value;
  input.focus();
  const first = start + lineStart.length + prefix.length;
  input.setSelectionRange(first, first + text.length);
}

async function insertImage(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || locked.value || !article.value) return;
  uploadError.value = articleImageError(file);
  if (uploadError.value) return;

  const key = bodyKey.value;
  const source = form.value[key];
  const point = bodyInput.value.selectionEnd;
  const before = source.slice(0, point);
  const after = source.slice(point);
  const description = contentCopy.value.imageText;
  const path = newArticleImagePath(article.value.id, file);
  const insert = (before && !before.endsWith('\n\n') ? '\n\n' : '')
    + '![' + description + '](' + path + ')'
    + (after.startsWith('\n\n') ? '' : '\n\n');
  const updatedBody = before + insert + after;
  if (!referencedArticleImages(updatedBody).includes(path)) {
    uploadError.value = 'uploadPosition';
    return;
  }
  uploading.value = true;
  try {
    await uploadArticleImage(path, file);
    if (disposed) return;
    form.value[key] = updatedBody;
    useLocalImage(path, file);
    if (mode.value === 'preview') mode.value = 'split';
    await nextTick();
    bodyInput.value?.setSelectionRange(point + insert.length, point + insert.length);
  } catch {
    uploadError.value = 'uploadFailed';
  } finally {
    uploading.value = false;
  }
  await nextTick();
  if (!uploadError.value) bodyInput.value?.focus();
}

function validate(action) {
  const minutes = Number(form.value.reading_minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 2147483647) {
    error.value = 'invalidMinutes';
    return false;
  }
  if (action === 'publish' || action === 'update') {
    const incomplete = ['zh', 'en'].find(lang => !form.value['title_' + lang].trim() || !form.value['body_' + lang].trim());
    if (incomplete) {
      error.value = 'incomplete';
      contentLanguage.value = incomplete;
      void nextTick(() => titleInput.value?.focus());
      return false;
    }
  }
  return true;
}

async function requestSave(action) {
  if (locked.value) return;
  error.value = result.value = '';
  if (!validate(action)) return;
  if (action === 'save') void saveArticle(action);
  else {
    pendingAction.value = action;
    await nextTick();
    dialog.value.showModal();
  }
}

async function saveArticle(action) {
  if (locked.value) return;
  dialog.value?.close();
  const current = article.value;
  const payload = {
    ...form.value,
    tags: form.value.tags.split('\n').map(tag => tag.trim()).filter(Boolean),
    reading_minutes: Number(form.value.reading_minutes),
    status: action === 'save' || action === 'withdraw' ? 'draft' : 'published',
    published_at: action === 'publish' ? (firstPublishedAt ??= new Date().toISOString()) : current?.published_at ?? null,
  };
  saving.value = true;
  try {
    const paths = imagePaths.value;
    if (paths.some(path => !current || !path.startsWith(current.id + '/'))) {
      error.value = 'imageReference';
      return;
    }
    const table = supabase.from('board_articles');
    let response;
    if (current) {
      response = await supabase.rpc('board_save_article', {
        article_id: current.id, expected_updated_at: current.updated_at, article: payload, image_paths: paths,
      }).select(fields).maybeSingle();
    } else {
      // 重试使用同一个 ID，避免请求返回前中断时保存出两篇文章。
      newId ??= crypto.randomUUID();
      response = await table.insert({ id: newId, ...payload }).select(fields).single();
      if (response.error?.code === '23505') {
        const existing = await supabase.from('board_articles').select(fields).eq('id', newId).maybeSingle();
        response = existing.error ? existing : { data: matchesSavedArticle(existing.data, payload) ? existing.data : null };
      }
    }
    if (response.error) throw response.error;
    if (!response.data) {
      error.value = 'changed';
      return;
    }
    resetEditor(response.data);
    firstPublishedAt = undefined;
    result.value = action;
    if (!current) emit('created', response.data.id);
  } catch (failure) {
    error.value = failure?.code === 'BR001' ? 'imageReference' : 'saveFailed';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="article-editor" :class="{ 'article-editor--help': helpOpen && !loading && !loadError }">
    <section class="dashboard-cover" :aria-label="t.body">
      <div v-if="loading || loadError" class="dashboard-paper article-editor-state">
        <p v-if="loading" role="status">{{ t.loading }}</p>
        <template v-else>
          <p role="alert">{{ t[loadError] }}</p>
          <button class="article-primary" type="button" @click="loadArticle(articleId)">{{ t.retry }}</button>
        </template>
      </div>
      <form v-else class="editor-paper" novalidate @submit.prevent :aria-busy="saving || uploading">
        <fieldset :disabled="locked" class="editor-fields">
          <div class="editor-title">
            <div class="editor-title-top">
              <label for="editor-title">{{ t.title }}</label>
              <div class="editor-title-actions">
                <div class="editor-switch" role="group" :aria-label="t.contentLanguage">
                  <button v-for="(label, code) in languages" :key="code" type="button" :lang="languageTags[code]"
                    :aria-pressed="contentLanguage === code" @click="contentLanguage = code">{{ label }}</button>
                </div>
                <span class="article-status" :class="published ? 'article-status--published' : 'article-status--draft'">
                  {{ published ? t.published : t.draft }}
                </span>
              </div>
            </div>
            <input id="editor-title" ref="titleInput" v-model="form[titleKey]" :lang="languageTags[contentLanguage]" :placeholder="t.placeholder">
          </div>

          <div class="editor-toolbar">
            <div class="editor-modes">
              <div class="editor-switch" role="group" :aria-label="t.modes">
                <button v-for="view in modes" :key="view" type="button" :aria-pressed="mode === view" @click="mode = view">{{ t[view] }}</button>
              </div>
              <button ref="helpButton" class="editor-help-button" type="button" aria-controls="editor-help"
                :aria-expanded="helpOpen" @click="helpOpen = !helpOpen">{{ t.help }} <span aria-hidden="true">{{ helpOpen ? '▾' : '▸' }}</span></button>
            </div>
            <div class="editor-tools" role="group" :aria-label="t.tools">
              <button v-for="tool in tools" :key="tool" type="button" @mousedown.prevent @click="insertMarkdown(tool)">{{ t[tool] }}</button>
              <span class="editor-upload">
                <input ref="fileInput" type="file" :accept="articleImageTypes" hidden @change="insertImage">
                <button type="button" :disabled="!article" @click="chooseImage">{{ t.upload }}</button>
                <small v-if="!article">{{ t.uploadFirst }}</small>
              </span>
            </div>
            <p v-if="uploadError" class="login-error editor-upload-error" role="alert">{{ t[uploadError] }}</p>
          </div>

          <div class="editor-spread" :class="{ 'editor-spread--split': mode === 'split' }">
            <div v-show="mode !== 'preview'" class="editor-source">
              <label for="editor-body" class="editor-page-label" :aria-label="t.body">MARKDOWN</label>
              <textarea id="editor-body" ref="bodyInput" v-model="form[bodyKey]" :lang="languageTags[contentLanguage]"
                :aria-label="t.body" :spellcheck="false"></textarea>
            </div>
            <div v-if="mode === 'split'" class="editor-binding" aria-hidden="true"></div>
            <section v-if="mode !== 'edit'" class="editor-preview" aria-labelledby="editor-preview-title">
              <h2 id="editor-preview-title" class="editor-page-label">{{ t.live }}</h2>
              <div v-if="preview" class="editor-preview-content" :lang="languageTags[contentLanguage]" tabindex="0">
                <div v-html="preview"></div>
                <div v-if="previewFailed" class="editor-preview-error">
                  <p class="login-error" role="status">{{ t.imagePreviewFailed }}</p>
                  <button v-if="canRetry" type="button" class="article-secondary" @click="retryPreviews">{{ t.imageRetry }}</button>
                </div>
              </div>
              <p v-else class="editor-preview-content editor-preview-empty">{{ t.previewEmpty }}</p>
            </section>
          </div>

          <details class="editor-details">
            <summary>{{ t.details }}</summary>
            <div class="editor-detail-fields">
              <label><span>{{ t.summary }} <span :lang="languageTags[contentLanguage]">· {{ languages[contentLanguage] }}</span></span>
                <textarea v-model="form[summaryKey]" :lang="languageTags[contentLanguage]" rows="3"></textarea>
              </label>
              <label>{{ t.tags }}<textarea v-model="form.tags" rows="3"></textarea></label>
              <label>{{ t.minutes }}<input v-model="form.reading_minutes" type="number" min="1" max="2147483647" step="1"></label>
            </div>
          </details>
        </fieldset>

        <footer class="editor-footer">
          <div class="editor-status-messages">
            <p v-if="error" class="login-error" role="alert">{{ t[error] }}</p>
            <p v-else role="status" :class="{ 'editor-dirty': dirty && !saving }">
              {{ uploading ? t.uploading : saving ? t.saving : result ? t.results[result] : dirty ? t.unsaved : article ? t.saved : t.fresh }}
            </p>
          </div>
          <div class="editor-save-actions">
            <button v-if="published" class="article-secondary" type="button" :disabled="locked" @click="requestSave('withdraw')">{{ t.withdraw }}</button>
            <button v-else class="article-secondary" type="button" :disabled="locked" @click="requestSave('save')">{{ t.save }}</button>
            <button class="article-primary" type="button" :disabled="locked" @click="requestSave(published ? 'update' : 'publish')">
              {{ published ? t.update : t.publish }}
            </button>
          </div>
        </footer>
      </form>
    </section>

    <aside v-if="!loading && !loadError" v-show="helpOpen" id="editor-help" class="editor-help" aria-labelledby="editor-help-title">
      <div class="editor-help-heading">
        <h2 id="editor-help-title">{{ t.helpTitle }}</h2>
        <button type="button" :aria-label="t.closeHelp" @click="closeHelp">×</button>
      </div>
      <dl>
        <div v-for="(example, key) in helpExamples" :key="key"><dt>{{ t[key] }}</dt><dd><code>{{ example }}</code></dd></div>
      </dl>
      <p>{{ t.codeNote }} {{ t.imageHelp }}</p>
    </aside>

    <dialog ref="dialog" class="article-dialog" aria-labelledby="editor-confirm-title" aria-describedby="editor-confirm-note">
      <div v-if="pendingAction" class="article-dialog-paper">
        <h3 id="editor-confirm-title">{{ t.dialogs[pendingAction][0] }}</h3>
        <p id="editor-confirm-note">{{ t.dialogs[pendingAction][1] }}</p>
        <div class="article-dialog-actions">
          <form method="dialog"><button class="article-secondary" type="submit" autofocus>{{ t.keepEditing }}</button></form>
          <button class="article-primary" type="button" @click="saveArticle(pendingAction)">{{ t.dialogs[pendingAction][2] }}</button>
        </div>
      </div>
    </dialog>
  </div>
</template>
