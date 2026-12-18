<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import Dashboard from './Dashboard.vue';
import { supabase } from './supabase.js';

const copy = {
  zh: {
    language: 'English', heading: '站长登录', intro: '登录后管理你的网站内容。',
    email: '邮箱', password: '密码', passwordHint: '请输入密码', login: '登录',
    signingIn: '正在登录…', checking: '正在检查登录状态…',
    accountHint: '使用部署时创建的管理员账号。',
    unconfigured: '请先按部署说明配置 Supabase。',
    invalid: '登录失败，请检查邮箱和密码。',
    failed: '暂时无法登录，请检查网络后重试。',
    denied: '此账号没有后台管理权限。',
    verifyFailed: '无法验证管理权限，请检查服务配置和网络后重试。',
    dashboard: '站点后台', articles: '文章管理', editor: '文章后台', logoutFailed: '退出失败，请重试。',
  },
  en: {
    language: '中文', heading: 'Site owner sign-in', intro: 'Sign in to manage your site content.',
    email: 'Email', password: 'Password', passwordHint: 'Enter your password', login: 'Sign in',
    signingIn: 'Signing in…', checking: 'Checking your session…',
    accountHint: 'Use the administrator account created during setup.',
    unconfigured: 'Configure Supabase using the deployment guide first.',
    invalid: 'Sign-in failed. Check your email and password.',
    failed: 'Could not sign in. Check your connection and try again.',
    denied: 'This account does not have admin access.',
    verifyFailed: 'Could not verify admin access. Check the service configuration and connection.',
    dashboard: 'Site administration', articles: 'Manage articles', editor: 'Article editor', logoutFailed: 'Could not sign out. Try again.',
  },
};

let preferredLanguage = 'zh';
try { preferredLanguage = localStorage.getItem('board-lang') === 'en' ? 'en' : 'zh'; } catch { /* 存储不可用 */ }
const language = ref(preferredLanguage);
const t = computed(() => copy[language.value]);
const email = ref('');
const password = ref('');
const account = ref(null);
const route = ref(location.hash);
const editorId = computed(() => route.value.match(/^#articles\/(new|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i)?.[1]);
const articlesOpen = computed(() => route.value === '#articles');
const pageTitle = computed(() => editorId.value ? t.value.editor : articlesOpen.value ? t.value.articles : t.value.dashboard);
const dashboard = ref(null);
const busy = ref(supabase ? 'checking' : '');
const message = ref('');
let authSubscription;
let sessionVersion = 0;

function updateLanguage() {
  document.documentElement.lang = language.value === 'en' ? 'en' : 'zh-CN';
  document.title = `${account.value ? pageTitle.value : t.value.heading} · Personal Board`;
}

function syncPage() {
  if (route.value === location.hash) return;
  if (dashboard.value?.canLeave() === false) {
    history.replaceState(history.state, '', route.value || location.pathname + location.search);
    return;
  }
  route.value = location.hash;
}

function articleCreated(id) {
  const hash = '#articles/' + id;
  history.replaceState(history.state, '', hash);
  route.value = hash;
}

function toggleLanguage() {
  language.value = language.value === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('board-lang', language.value); } catch { /* 存储不可用 */ }
}

async function verifyAdmin(session) {
  if (!session) return;
  const version = sessionVersion;
  let result;
  try { result = await supabase.rpc('board_admin_access'); } catch { result = { error: true }; }
  if (version !== sessionVersion) return;
  if (!result.error && result.data === true) {
    account.value = session.user;
    return;
  }
  account.value = null;
  message.value = result.error ? 'verifyFailed' : 'denied';
  // 资格检查失败时清理本机上的登录会话。
  try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* 此处仍保持未授权状态 */ }
}

async function restoreSession() {
  const version = sessionVersion;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (version !== sessionVersion) return;
    if (error) message.value = 'verifyFailed';
    else await verifyAdmin(data.session);
  } catch {
    message.value = 'verifyFailed';
  } finally {
    busy.value = '';
  }
}

async function signIn() {
  if (!supabase || busy.value) return;
  busy.value = 'signingIn';
  message.value = '';
  const version = sessionVersion;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.value.trim(), password: password.value,
    });
    if (version !== sessionVersion) return;
    if (error || !data.session) {
      message.value = error?.code === 'invalid_credentials' ? 'invalid' : 'failed';
      return;
    }
    await verifyAdmin(data.session);
  } catch {
    message.value = 'failed';
  } finally {
    password.value = '';
    busy.value = '';
  }
}

async function signOut() {
  if (busy.value || dashboard.value?.canLeave() === false) return;
  busy.value = 'signingOut';
  message.value = '';
  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) message.value = 'logoutFailed';
    else account.value = null;
  } catch {
    message.value = 'logoutFailed';
  } finally {
    busy.value = '';
  }
}

watch([language, account, pageTitle], updateLanguage, { immediate: true });

onMounted(() => {
  window.addEventListener('hashchange', syncPage);
  if (!supabase) return;
  authSubscription = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      sessionVersion += 1;
      account.value = null;
    }
  }).data.subscription;
  void restoreSession();
});
onUnmounted(() => {
  window.removeEventListener('hashchange', syncPage);
  authSubscription?.unsubscribe();
});
</script>

<template>
  <Dashboard v-if="account" ref="dashboard" :language="language" :title="pageTitle" :language-label="t.language"
    :signing-out="!!busy" :articles-open="articlesOpen" :editor-id="editorId"
    @toggle-language="toggleLanguage" @sign-out="signOut" @article-created="articleCreated">
    <template #account-status>
      <p v-if="message" class="login-error" role="alert">{{ t[message] }}</p>
    </template>
  </Dashboard>
  <main v-else class="login-desk">
    <section class="login-cover" aria-labelledby="login-title">
      <div class="login-paper">
        <header class="login-header">
          <div class="login-topline">
            <span class="login-label" lang="en">NOTEBOOK / ADMIN</span>
            <button class="login-language" type="button" :lang="language === 'zh' ? 'en' : 'zh'" @click="toggleLanguage">{{ t.language }}</button>
          </div>
          <h1 id="login-title">{{ t.heading }}</h1>
          <p>{{ t.intro }}</p>
        </header>

        <form class="login-form" :aria-busy="!!busy" @submit.prevent="signIn">
          <div class="login-field">
            <label for="admin-email">{{ t.email }}</label>
            <input id="admin-email" v-model="email" type="email" name="email" autocomplete="username" placeholder="name@example.com" required :disabled="!supabase || !!busy">
          </div>
          <div class="login-field">
            <label for="admin-password">{{ t.password }}</label>
            <input id="admin-password" v-model="password" type="password" name="password" autocomplete="current-password" :placeholder="t.passwordHint" required :disabled="!supabase || !!busy">
          </div>
          <p v-if="message" class="login-error" role="alert">{{ t[message] }}</p>
          <button class="login-primary" type="submit" :disabled="!supabase || !!busy">{{ busy ? t[busy] : t.login }}</button>
          <p v-if="!supabase" class="login-help">{{ t.unconfigured }}</p>
          <p v-else class="login-help">{{ t.accountHint }}</p>
        </form>
      </div>
    </section>
  </main>
</template>
