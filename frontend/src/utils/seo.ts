import type { PublicDocument } from '@/api/documents'

export const siteTitle = 'GUOER / 陈果 · Music in Motion'
const defaultDescription = '陈果 GUOER 的音乐、影像与互动视觉空间。用耳朵听，也用指尖感受。'

function setDescription(content: string) {
  const meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (meta) meta.content = content
}

export function setPageHead(title: string) {
  document.title = title
  setDescription(defaultDescription)
  document.head.querySelectorAll('[data-article-head]').forEach(node => node.remove())
}

export function setArticleHead(article: PublicDocument) {
  const title = `${article.title} · GUOER`
  const description = article.summary?.trim() || article.title
  const origin = import.meta.env.VITE_PUBLIC_SITE_ORIGIN || window.location.origin
  const url = new URL(`/documents/${encodeURIComponent(article.slug)}`, origin).href
  setPageHead(title)
  setDescription(description)

  const canonical = document.createElement('link')
  canonical.rel = 'canonical'
  canonical.href = url
  canonical.dataset.articleHead = ''
  document.head.append(canonical)

  for (const [property, content] of Object.entries({
    'og:title': title, 'og:description': description, 'og:url': url,
  })) {
    const meta = document.createElement('meta')
    meta.setAttribute('property', property)
    meta.content = content
    meta.dataset.articleHead = ''
    document.head.append(meta)
  }
}
