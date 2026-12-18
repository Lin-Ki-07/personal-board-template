import { supabase } from './supabase.js';

const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const limit = 5 * 1024 * 1024;
const images = () => supabase.storage.from('board-article-images');

export const articleImageTypes = Object.keys(extensions).join(',');

export function articleImageError(file) {
  if (!Object.hasOwn(extensions, file.type) || !file.size) return 'uploadType';
  if (file.size > limit) return 'uploadSize';
  return '';
}

export function newArticleImagePath(articleId, file) {
  return articleId + '/' + crypto.randomUUID() + '.' + extensions[file.type];
}

export async function uploadArticleImage(path, file) {
  const { error } = await images().upload(path, file, {
    upsert: false, contentType: file.type,
  });
  if (error) throw error;
}

export async function downloadArticleImage(path, signal) {
  const { data, error } = await images().download(path, {}, { signal, cache: 'no-store' });
  if (error) throw error;
  if (!Object.hasOwn(extensions, data.type)) throw new Error('Unexpected image type');
  return data;
}
