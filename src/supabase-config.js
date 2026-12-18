const url = import.meta.env.VITE_SUPABASE_URL?.trim();
export const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function getProjectUrl() {
  if (!url || !/^sb_publishable_[\w-]+$/.test(key ?? '')) return null;
  try {
    const parsed = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return null;
    if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    return parsed.href.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export const projectUrl = getProjectUrl();
