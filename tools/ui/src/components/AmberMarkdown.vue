<script lang="ts">
import { computed, defineComponent, h, type PropType } from 'vue'
import { renderMarkdown } from './markdown'

export interface AmberMarkdownProps {
  /** The Markdown text to show. */
  source: string
}

// A render function rather than a template with v-html: the output is markdown-it's, which
// escapes raw HTML and drops unsafe links (see markdown.ts), so it's safe to insert as HTML.
export default defineComponent({
  name: 'AmberMarkdown',
  props: {
    source: { type: String as PropType<AmberMarkdownProps['source']>, required: true },
  },
  setup(props) {
    const html = computed(() => renderMarkdown(props.source))
    return () => h('div', { class: 'amber-markdown', innerHTML: html.value })
  },
})
</script>
