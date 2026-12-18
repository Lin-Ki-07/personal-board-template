<script setup>
import { computed, ref, watch } from 'vue';
import ArticleList from './ArticleList.vue';
import ArticleEditor from './ArticleEditor.vue';
import './dashboard.css';

const props = defineProps({
  language: { type: String, required: true },
  title: { type: String, required: true },
  languageLabel: { type: String, required: true },
  signingOut: Boolean,
  articlesOpen: Boolean,
  editorId: String,
});
defineEmits(['toggle-language', 'sign-out', 'article-created']);

const modules = [
  {
    id: 'articles',
    zh: { label: '随笔本', title: '文章', description: '中英文随笔、草稿和发布' },
    en: { label: 'Notebook', title: 'Articles', description: 'Chinese and English posts, drafts, and publishing' },
  },
  {
    id: 'works',
    zh: { label: '作品档案', title: '作品', description: '作品封面、详情和首页展示' },
    en: { label: 'Portfolio archive', title: 'Works', description: 'Project covers, details, and homepage placement' },
  },
  {
    id: 'about',
    zh: { label: '个人工牌', title: '关于我', description: '自我介绍、技能、经历和外部链接' },
    en: { label: 'Profile badge', title: 'About me', description: 'Bio, skills, experience, and external links' },
  },
  {
    id: 'plans',
    zh: { label: '首页台历', title: '近期计划', description: '首页台历上的计划与完成状态' },
    en: { label: 'Desk calendar', title: 'Upcoming plans', description: 'Calendar plans and their completion status' },
  },
  {
    id: 'settings',
    zh: { label: '站点资料', title: '站点设置', description: '站点名称、欢迎语、邮箱与其他内容' },
    en: { label: 'Site information', title: 'Site settings', description: 'Site name, welcome message, contact email, and more' },
  },
];

const copy = {
  zh: { heading: '内容管理', intro: '选择要更新的网站内容。', articles: '管理文章', back: '返回控制台', backToArticles: '返回文章列表', pending: '待接入', logout: '退出登录', signingOut: '正在退出…' },
  en: { heading: 'Content management', intro: 'Choose a section to manage.', articles: 'Manage articles', back: 'Back to dashboard', backToArticles: 'Back to articles', pending: 'Coming soon', logout: 'Sign out', signingOut: 'Signing out…' },
};
const t = computed(() => copy[props.language]);
const heading = ref(null);
const editor = ref(null);
watch([() => props.articlesOpen, () => !!props.editorId], () => heading.value?.focus(), { flush: 'post' });
defineExpose({ canLeave: () => editor.value?.canLeave() ?? true });
</script>

<template>
  <main class="dashboard" :class="{ 'dashboard--articles': articlesOpen, 'dashboard--editor': editorId }">
    <header class="dashboard-header">
      <div>
        <span class="login-label" lang="en">NOTEBOOK / ADMIN</span>
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
      </div>
      <div class="dashboard-account">
        <div class="dashboard-actions">
          <button class="login-language" type="button" :lang="language === 'zh' ? 'en' : 'zh'" @click="$emit('toggle-language')">{{ languageLabel }}</button>
          <a v-if="editorId" class="dashboard-button dashboard-back" href="#articles"><span aria-hidden="true">←</span> {{ t.backToArticles }}</a>
          <a v-if="articlesOpen" class="dashboard-button dashboard-back" href="#"><span aria-hidden="true">←</span> {{ t.back }}</a>
          <button class="dashboard-button" type="button" :disabled="signingOut" @click="$emit('sign-out')">{{ signingOut ? t.signingOut : t.logout }}</button>
        </div>
        <slot name="account-status" />
      </div>
    </header>

    <ArticleEditor v-if="editorId" ref="editor" :language="language" :article-id="editorId" :signing-out="signingOut"
      @created="$emit('article-created', $event)" />
    <ArticleList v-else-if="articlesOpen" :language="language" />
    <section v-else class="dashboard-cover" aria-labelledby="dashboard-content-title">
      <div class="dashboard-paper">
        <div class="dashboard-intro">
          <h2 id="dashboard-content-title">{{ t.heading }}</h2>
          <p>{{ t.intro }}</p>
        </div>
        <ul class="dashboard-modules">
          <li v-for="module in modules" :key="module.id" class="dashboard-module" :class="`dashboard-module--${module.id}`">
            <p class="dashboard-label">{{ module[language].label }}</p>
            <h3>{{ module[language].title }}</h3>
            <p class="dashboard-description">{{ module[language].description }}</p>
            <a v-if="module.id === 'articles'" class="dashboard-card-action" href="#articles">{{ t.articles }} <span aria-hidden="true">→</span></a>
            <span v-else class="dashboard-card-action dashboard-pending">{{ t.pending }}</span>
          </li>
        </ul>
      </div>
    </section>
  </main>
</template>
