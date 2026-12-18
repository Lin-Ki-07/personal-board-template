import DOMPurify from 'dompurify';
import { Marked } from 'marked';

const markdown = new Marked({
  breaks: true,
  renderer: {
    html({ text }) {
      return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    },
  },
});

const articleImagePath = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/[0-9a-f-]+\.(?:jpg|jpeg|png|webp|gif)$/;

export function referencedArticleImages(...sources) {
  return [...new Set(sources.flatMap(source => [...markdownFragment(source).querySelectorAll('img[src]')]
    .map(img => img.getAttribute('src')).filter(path => articleImagePath.test(path))))];
}

export function renderMarkdown(source, imageUrls = {}) {
  const fragment = markdownFragment(source);
  for (const img of fragment.querySelectorAll('img')) {
    const path = img.getAttribute('src') ?? '';
    if (articleImagePath.test(path) && imageUrls[path]) img.src = imageUrls[path];
    else if (/^https?:\/\//i.test(path)) img.referrerPolicy = 'no-referrer';
    else img.replaceWith(document.createTextNode(img.alt));
  }
  const container = document.createElement('div');
  container.append(fragment);
  return container.innerHTML;
}

function markdownFragment(source) {
  const fragment = DOMPurify.sanitize(markdown.parse(source), {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ['a', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'hr', 'img', 'li', 'ol', 'p', 'pre', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul'],
    ALLOWED_ATTR: ['alt', 'href', 'src', 'start', 'title'],
    ALLOW_DATA_ATTR: false,
  });
  // 文章链接在新标签页打开。
  for (const link of fragment.querySelectorAll('a[href]')) {
    if (/^(https?:\/\/|mailto:)/i.test(link.getAttribute('href'))) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    } else link.removeAttribute('href');
  }
  return fragment;
}
