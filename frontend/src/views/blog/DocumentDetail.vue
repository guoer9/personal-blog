<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MarkdownIt from 'markdown-it'
import { getDocument, type PublicDocument } from '@/api/documents'
import { formatDate } from '@/utils/format'
import NotionBlocks from '@/components/notion/NotionBlocks.vue'
import ArticleDiscussion from '@/components/blog/ArticleDiscussion.vue'
import ArticleContentsNav from '@/components/blog/ArticleContentsNav.vue'
import { prefersReducedMotion } from '@/graphics/motion'
import { setArticleHead, setPageHead, siteTitle } from '@/utils/seo'
import { visualRuntimeKey, type VisualRuntimeBridge } from '@/graphics/runtime/visualRuntimeHandle'
import type { LibraryPageState } from '@/graphics/scenes/pageStates'

const route = useRoute()
const router = useRouter()
const runtime = inject<Ref<VisualRuntimeBridge | null>>(visualRuntimeKey, ref(null))
const entry = ref<PublicDocument | null>(null)
const loading = ref(true)
const failed = ref(false)
const commentCount = ref(0)
const readingProgress = ref(0)
const documentContent = ref<HTMLElement | null>(null)
const headings = ref<{ id: string; text: string; level: number }[]>([])
let previousFragmentPath: string | undefined
const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false })
const rendered = computed(() => markdown.render(entry.value?.content || ''))
const cover = computed(() => entry.value?.cover_url && /^\/api\/v1\/documents\/media\/[a-f0-9-]{36}\/[a-f0-9]{64}\.(png|jpg|gif|webp)$/.test(entry.value.cover_url) ? entry.value.cover_url : undefined)
let controller: AbortController | null = null
let unregisterLibraryAnchor: (() => void) | null = null

function collectHeadings(content: HTMLElement) {
  const ids = new Set<string>()
  return Array.from(content.querySelectorAll<HTMLHeadingElement>('h2, h3')).flatMap(heading => {
    const text = heading.textContent.trim()
    if (!text) return []
    const base = 'heading-' + (text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '') || 'section')
    let id = base
    for (let suffix = 2; ids.has(id); suffix++) id = `${base}-${suffix}`
    ids.add(id)
    heading.id = id
    heading.tabIndex = -1
    return [{ id, text, level: Number(heading.tagName.slice(1)) }]
  })
}

function positionFragment(hash: string) {
  const content = documentContent.value
  if (!content || !hash || hash === '#main-content') return
  const target = document.getElementById(hash.slice(1))
  if (!target || (hash === '#discussion' ? target.parentElement !== content.parentElement : !content.contains(target))) return
  let child = target
  for (let parent = target.parentElement; parent && parent !== content; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement && child.tagName !== 'SUMMARY') parent.open = true
    child = parent
  }
  target.focus({ preventScroll: true })
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' })
}

function navigateFragment(event: MouseEvent) {
  const link = (event.target as Element).closest('a[href^="#"]')
  if (!link) return
  event.stopPropagation()
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const { hash } = router.resolve(route.fullPath.split('#')[0] + link.getAttribute('href'))
  if (hash === '#main-content') return
  event.preventDefault()
  if (hash === route.hash) positionFragment(hash)
  else void router.push({ path: route.path, query: route.query, hash })
}

function publishLibraryState() {
  const state: LibraryPageState = {
    mode: 'detail', category: entry.value?.categories[0] || null,
    itemCount: entry.value ? 1 : 0, page: 1, readingProgress: readingProgress.value,
  }
  runtime.value?.setPageState('library', state)
}

function updateReadingProgress() {
  const content = documentContent.value
  if (!content) { readingProgress.value = 0; publishLibraryState(); return }
  const rect = content.getBoundingClientRect()
  const distance = Math.max(0, rect.height - window.innerHeight)
  readingProgress.value = distance === 0 ? 100 : Math.min(100, Math.max(0, (-rect.top / distance) * 100))
  publishLibraryState()
}

watch([entry, runtime, documentContent], async ([loadedEntry, activeRuntime, content]) => {
  unregisterLibraryAnchor?.()
  unregisterLibraryAnchor = null
  publishLibraryState()
  if (!loadedEntry || !activeRuntime) return
  await nextTick()
  const anchor = content || documentContent.value
  if (!anchor) return
  unregisterLibraryAnchor = activeRuntime.registerAnchor?.('library-document-content', anchor) ?? null
  activeRuntime.measureAnchors?.()
}, { flush: 'post' })

watch(documentContent, (content) => {
  headings.value = content ? collectHeadings(content) : []
}, { flush: 'post' })

watch([documentContent, () => route.path, () => route.hash], async ([content, path, hash], _, onCleanup) => {
  if (!content) {
    previousFragmentPath = undefined
    return
  }
  if (entry.value?.slug !== route.params.slug) return
  const fragmentPath = path + hash
  if (previousFragmentPath === fragmentPath) return
  let cancelled = false
  onCleanup(() => { cancelled = true })
  await nextTick()
  if (cancelled) return
  previousFragmentPath = fragmentPath
  positionFragment(hash)
}, { flush: 'post' })

onMounted(() => {
  window.addEventListener('scroll', updateReadingProgress, { passive: true })
  window.addEventListener('resize', updateReadingProgress)
})

async function load() {
  const slug = route.params.slug
  if (typeof slug !== 'string') {
    controller?.abort()
    return
  }
  // Canonical replacement reuses the loaded body and its single view increment.
  if (entry.value?.slug === slug) return
  controller?.abort()
  const current = new AbortController(); controller = current
  entry.value = null; loading.value = true; failed.value = false
  setPageHead(`资料 · ${siteTitle}`)
  try {
    const response = await getDocument(slug, current.signal)
    if (current.signal.aborted) return
    entry.value = response.data
    commentCount.value = response.data.comment_count || 0
    readingProgress.value = 0
    if (response.data.slug !== slug) {
      await router.replace({
        path: `/documents/${encodeURIComponent(response.data.slug)}`,
        query: route.query,
        hash: route.hash,
      })
    }
    if (current.signal.aborted) return
    setArticleHead(response.data)
  } catch (cause) {
    if (!current.signal.aborted) {
      failed.value = (cause as { response?: { status?: number } })?.response?.status !== 404
      setPageHead(`${failed.value ? '资料暂不可用' : '资料未找到'} · GUOER`)
    }
  } finally { if (!current.signal.aborted) loading.value = false }
}
watch(() => route.params.slug, load, { immediate: true })
onBeforeUnmount(() => {
  controller?.abort()
  unregisterLibraryAnchor?.()
  window.removeEventListener('scroll', updateReadingProgress)
  window.removeEventListener('resize', updateReadingProgress)
})
</script>

<template>
  <article v-if="entry" class="document-detail page-stage page-shell" @click="navigateFragment" @load.capture="runtime?.measureAnchors?.()">
    <header class="simple-page-header">
      <router-link to="/writing" class="back-link">← 返回档案 / ARCHIVE</router-link>
      <p class="section-kicker">Archive / 创作与记录</p>
      <img v-if="cover" :src="cover" class="document-cover" alt="" />
      <span v-if="entry.icon" class="document-icon" aria-hidden="true">{{ entry.icon }}</span>
      <h1>{{ entry.title }}</h1>
      <div class="document-meta">
        <span>作者 {{ entry.author?.username || entry.author_label || 'Notion 导入' }}</span>
        <time :datetime="entry.updated_at">更新于 {{ formatDate(entry.updated_at) }}</time>
        <span>{{ entry.view_count || 0 }} 次阅读</span>
        <a href="#discussion">{{ commentCount }} 条评论</a>
        <a v-if="entry.external_url" :href="entry.external_url" target="_blank" rel="noopener noreferrer">Notion 原文 ↗</a>
      </div>
      <nav v-if="entry.categories.length" class="document-categories" aria-label="文章标签">
        <router-link v-for="category in entry.categories" :key="category" :to="{ path: '/documents', query: { category } }">{{ category }}</router-link>
      </nav>
      <p v-else class="document-no-tags">暂无标签</p>
    </header>
    <ArticleContentsNav v-if="headings.length >= 3" :headings="headings" :progress="readingProgress" />
    <div v-if="entry.blocks" ref="documentContent" class="document-content"><NotionBlocks :blocks="entry.blocks" /></div>
    <div v-else ref="documentContent" class="document-content document-markdown" v-html="rendered" />
    <ArticleDiscussion v-if="entry.id" :key="`${entry.kind}:${entry.id}`" :kind="entry.kind" :article-id="entry.id" :initial-count="commentCount" @count-change="commentCount = $event" />
    <footer><router-link to="/writing" class="editorial-button">继续浏览档案 ↗</router-link></footer>
  </article>
  <div v-else class="document-state page-stage page-shell" :role="failed ? 'alert' : 'status'"><p class="section-kicker">{{ loading ? 'Loading document' : failed ? 'Unable to load' : 'Document not found' }}</p><h1>{{ loading ? '正在读取资料…' : failed ? '暂时无法读取这份资料。' : '资料未找到' }}</h1><p v-if="!loading && !failed">链接可能已失效，或这份资料已不再公开。</p><button v-if="failed" type="button" class="editorial-button" data-action="retry" @click="load">重新读取</button> <router-link v-if="!loading" to="/documents" class="editorial-button editorial-button--acid">返回资料库 ↗</router-link></div>
</template>

<style scoped>
.document-detail {
  /* A shared reading palette for both Markdown and recursive Notion blocks. */
  --notion-text: #dfddd5;
  --notion-heading: #f2f0e9;
  --notion-muted: #aaa89f;
  --notion-link: #a9c4ff;
  --notion-link-underline: #7185af;
  --notion-quote-border: #a2b882;
  --notion-surface: #191c1a;
  --notion-border: #41463f;
  --notion-inline-code: #f2b6c9;
  --notion-inline-code-background: #262126;
  --notion-gray: #b7b8b2;
  --notion-brown: #d7b397;
  --notion-orange: #f1b27d;
  --notion-yellow: #e4cc80;
  --notion-green: #a5cfb3;
  --notion-blue: #a9c4ff;
  --notion-purple: #cbb4ed;
  --notion-pink: #e7adc9;
  --notion-red: #f0aaa2;
  --notion-gray-background: #272927;
  --notion-brown-background: #342820;
  --notion-orange-background: #38281d;
  --notion-yellow-background: #35301c;
  --notion-green-background: #213027;
  --notion-blue-background: #222d40;
  --notion-purple-background: #2d2639;
  --notion-pink-background: #352532;
  --notion-red-background: #382523;
}
.document-meta a { color: var(--notion-link); text-underline-offset: 3px; }.document-no-tags { color: var(--muted); font-size: .8rem; }
.document-detail { max-width: 1100px; }.document-cover { display: block; width: 100%; max-height: 300px; object-fit: cover; margin: 24px 0; }.document-icon { display: block; font-size: 3rem; margin: 20px 0; }.simple-page-header h1 { font-size: clamp(2.4rem,6vw,5rem); line-height: 1.2; overflow-wrap: anywhere; }.document-meta { display: flex; flex-wrap: wrap; gap: 24px; color: var(--muted); font: .7rem var(--mono-font); margin: 24px 0; }.document-categories { display: flex; flex-wrap: wrap; gap: 10px; }.document-categories a { color: var(--ink); text-decoration: none; padding: 8px 12px; border: 1px solid var(--line); font-size: .8rem; }.document-content { color: var(--notion-text); max-width: 800px; margin: 50px auto 70px; font-size: 1.02rem; line-height: 1.95; overflow-wrap: anywhere; }.document-markdown :deep(h2) { margin: 2em 0 .8em; font: 400 clamp(1.6rem,4vw,2.2rem)/1.4 var(--display-font); }.document-markdown :deep(h3) { margin: 1.7em 0 .7em; font-size: 1.3rem; }.document-markdown :deep(h1) { font: 400 2.5rem/1.4 var(--display-font); }.document-markdown :deep(a) { color: var(--notion-link); text-decoration-color: var(--notion-link-underline); text-underline-offset: 4px; }.document-markdown :deep(img) { max-width: 100%; height: auto; }.document-markdown :deep(pre) { overflow-x: auto; background: var(--notion-surface); border: 1px solid var(--line); padding: 20px; font: .8rem/1.8 var(--mono-font); white-space: pre; }.document-markdown :deep(:not(pre) > code) { font-family: var(--mono-font); font-size: .85em; color: var(--notion-inline-code); background: var(--notion-inline-code-background); padding: 2px 5px; }.document-markdown :deep(blockquote) { margin: 24px 0; border-left: 3px solid var(--notion-quote-border); padding: 4px 22px; color: var(--notion-text); }.document-markdown :deep(table) { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }.document-markdown :deep(th),.document-markdown :deep(td) { border: 1px solid var(--line); padding: 8px 14px; }.document-markdown :deep(ul),.document-markdown :deep(ol) { padding-left: 1.5em; }.document-detail footer { border-top: 1px solid var(--line); padding: 30px 0; }.document-state { padding-top: 100px; }.document-state h1 { font: 400 clamp(2.3rem,5vw,4rem)/1.3 var(--display-font); }.document-state > p { color: var(--muted); }:is(a,button):focus-visible { outline: 3px solid var(--notion-link, #a9c4ff); outline-offset: 4px; }
.document-markdown :deep(:is(h1, h2, h3, h4, h5, h6)) { color: var(--notion-heading); }
.document-markdown :deep(th) { background: var(--notion-surface); }
</style>
