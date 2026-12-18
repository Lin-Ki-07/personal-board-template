<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { projectUrl } from './supabase-config.js';

const frame = ref(null);
const audio = new Audio();
const songs = [{ title: 'Go Solo', artist: 'Tom Rosenthal', src: './prototype/music/go-solo.mp3' }];
let index = 0;
let playing = false;
audio.preload = 'none';
audio.volume = Math.min(1, Math.max(0, Number(localStorage.getItem('board-volume') ?? 0.6)));
audio.muted = localStorage.getItem('board-muted') === '1';

const params = new URLSearchParams(location.search);
const target = params.get('p') || 'intro.html';
const allowed = new Set(['intro.html', 'index.html', 'works.html', 'about.html', 'blog.html', 'guestbook.html', 'mailbox.html']);
const page = allowed.has(target.split('?')[0]) ? target : 'index.html';
let articleRequest;

function clearArticleRequest() {
  if (!articleRequest) return;
  articleRequest.controller.abort();
  for (const url of articleRequest.imageUrls) URL.revokeObjectURL(url);
  articleRequest = undefined;
}

function syncPageURL() {
  const child = frame.value.contentWindow.location;
  const filename = child.pathname.split('/').pop();
  if (!allowed.has(filename)) return;
  const url = new URL(location.href);
  url.searchParams.set('p', filename + child.search);
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function onFrameLoad() {
  if (projectUrl) {
    try {
      if (articleRequest?.document !== frame.value.contentDocument) clearArticleRequest();
      syncPageURL();
    } catch { /* 只同步同源页面 */ }
  }
  report();
}

async function onArticleMessage(event) {
  const message = event.data.boardArticles;
  if (!projectUrl || event.origin !== location.origin) return;
  const child = frame.value.contentDocument;
  if (!child) return;
  const view = child.location.pathname.split('/').pop();
  if (view !== 'blog.html' && view !== 'index.html') return;
  if (message.syncURL) {
    syncPageURL();
    return;
  }
  if (typeof message.request !== 'number') return;
  clearArticleRequest();
  const controller = new AbortController();
  const id = new URLSearchParams(child.location.search).get('id');
  const imageUrls = new Set();
  articleRequest = { controller, document: child, imageUrls };
  const send = (data) => {
    if (!controller.signal.aborted && frame.value?.contentDocument === child) {
      event.source.postMessage({ boardArticleData: { request: message.request, ...data } }, location.origin);
    }
  };
  try {
    const { readPublicArticles } = await import('./public-articles.js');
    send(await readPublicArticles(view === 'index.html' ? 'home' : 'blog', id, { signal: controller.signal, imageUrls }));
  } catch {
    send({ error: true });
  }
}

function report(event) {
  frame.value?.contentWindow?.postMessage({ boardMusicState: {
    on: playing, i: index, time: audio.currentTime, volume: audio.volume, muted: audio.muted, event,
  } }, '*');
}
function onPlay() { playing = true; report(); }
function onPause() { playing = false; report(); }
function onEnded() {
  if (songs.length > 1) { index = (index + 1) % songs.length; audio.src = songs[index].src; audio.play().catch(() => {}); return; }
  playing = false; report('ended');
}
function onError() { playing = false; report('error'); }
function onMessage(e) {
  if (e.source !== frame.value?.contentWindow) return;
  if (e.data?.boardArticles) {
    void onArticleMessage(e);
    return;
  }
  if (!e.data?.boardMusic) return;
  const value = e.data.value;
  switch (e.data.boardMusic) {
    case 'toggle': if (playing) audio.pause(); else { if (!audio.src) audio.src = songs[index].src; audio.play().catch(() => {}); } break;
    case 'play': if (!audio.src) audio.src = songs[index].src; audio.play().catch(() => {}); break;
    case 'pause': audio.pause(); break;
    case 'replay': if (!audio.src) audio.src = songs[index].src; audio.currentTime = 0; audio.play().catch(() => {}); break;
    case 'next': index = (index + 1) % songs.length; audio.src = songs[index].src; audio.play().catch(() => {}); break;
    case 'volume': audio.volume = Math.min(1, Math.max(0, value)); audio.muted = value === 0; localStorage.setItem('board-volume', audio.volume); localStorage.setItem('board-muted', audio.muted ? '1' : '0'); report(); break;
    case 'mute': audio.muted = !audio.muted; localStorage.setItem('board-muted', audio.muted ? '1' : '0'); report(); break;
    case 'state': report(); break;
  }
}
onMounted(() => {
  window.addEventListener('message', onMessage);
  audio.addEventListener('play', onPlay);
  audio.addEventListener('pause', onPause);
  audio.addEventListener('ended', onEnded);
  audio.addEventListener('error', onError);
});
onUnmounted(() => {
  window.removeEventListener('message', onMessage);
  clearArticleRequest();
  audio.pause();
});
</script>

<template>
  <iframe ref="frame" :src="`./prototype/${page}`" :data-board-articles="projectUrl ? 'online' : null"
    title="个人网站" allow="autoplay" @load="onFrameLoad"></iframe>
</template>

<style>
html, body, #app { margin: 0; width: 100%; height: 100%; overflow: hidden; }
iframe { display: block; width: 100%; height: 100%; border: 0; }
</style>
