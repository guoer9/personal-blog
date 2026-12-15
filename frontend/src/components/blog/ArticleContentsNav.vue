<script setup lang="ts">
defineProps<{
  headings: { id: string; text: string; level: number }[]
  progress: number
}>()
</script>

<template>
  <details class="contents" open>
    <summary>文章目录</summary>
    <nav aria-label="文章目录">
      <ol>
        <li v-for="heading in headings" :key="heading.id" :class="{ subheading: heading.level === 3 }">
          <a :href="'#' + encodeURIComponent(heading.id)">{{ heading.text }}</a>
        </li>
      </ol>
    </nav>
    <progress :value="progress" max="100" aria-label="阅读进度" />
  </details>
</template>

<style scoped>
.contents {
  max-width: 800px;
  margin: 32px auto 0;
  padding: 12px 0;
  border-block: 1px solid var(--line);
  overflow-wrap: anywhere;
}
summary { cursor: pointer; }
ol { margin: 8px 0 12px; padding-left: 1.5em; }
.subheading { margin-inline-start: 1.25em; }
a { display: inline-block; padding-block: 4px; color: var(--notion-link); text-underline-offset: 3px; }
progress { width: 100%; height: 6px; accent-color: var(--acid); }
</style>
