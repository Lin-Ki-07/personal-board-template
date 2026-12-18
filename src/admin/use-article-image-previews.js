import { computed, onUnmounted, reactive, ref, watch } from 'vue';
import { downloadArticleImage } from './article-images.js';

export function useArticleImagePreviews(article, imagePaths, currentImagePaths) {
  const imageUrls = reactive({});
  const pending = new Map();
  const failed = ref([]);
  const canPreview = path => article.value && path.startsWith(article.value.id + '/');
  const canRetry = computed(() => currentImagePaths.value.some(path => failed.value.includes(path)));
  const previewFailed = computed(() => canRetry.value || currentImagePaths.value.some(path => !canPreview(path)));

  function useLocalImage(path, file) {
    if (imageUrls[path]) URL.revokeObjectURL(imageUrls[path]);
    imageUrls[path] = URL.createObjectURL(file);
  }

  async function loadPreview(path) {
    const controller = new AbortController();
    pending.set(path, controller);
    try {
      const file = await downloadArticleImage(path, controller.signal);
      if (!controller.signal.aborted && !imageUrls[path]) useLocalImage(path, file);
    } catch {
      if (!controller.signal.aborted && !imageUrls[path]) failed.value = [...failed.value, path];
    } finally {
      if (pending.get(path) === controller) pending.delete(path);
    }
  }

  function clearUnusedPreviews(paths) {
    for (const path of Object.keys(imageUrls)) {
      if (paths.has(path)) continue;
      URL.revokeObjectURL(imageUrls[path]);
      delete imageUrls[path];
    }
    for (const [path, controller] of pending) {
      if (paths.has(path)) continue;
      controller.abort();
      pending.delete(path);
    }
    failed.value = failed.value.filter(path => paths.has(path));
  }

  function loadCurrentPreviews() {
    for (const path of currentImagePaths.value) {
      if (canPreview(path) && !imageUrls[path] && !pending.has(path) && !failed.value.includes(path)) void loadPreview(path);
    }
  }

  function retryPreviews() {
    failed.value = [];
    loadCurrentPreviews();
  }

  watch([imagePaths, currentImagePaths, () => article.value?.id], () => {
    clearUnusedPreviews(new Set(imagePaths.value.filter(canPreview)));
    loadCurrentPreviews();
  }, { immediate: true });
  onUnmounted(() => clearUnusedPreviews(new Set()));

  return { imageUrls, previewFailed, canRetry, useLocalImage, retryPreviews };
}
