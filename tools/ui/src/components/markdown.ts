import MarkdownIt, {
  type MarkdownIt as MarkdownItParser,
  type RendererRule,
  type StateCore,
} from 'markdown-it'

const WEB_LINK = /^https?:\/\//i
const TASK_MARKER = /^\[([ xX])\]\s+/

/**
 * Turns a list item that starts with "[ ]" or "[x]" into a task item: the marker becomes a box
 * (docs/amberui.md 4.19), and the item loses its bullet.
 */
function taskLists(state: StateCore): void {
  const tokens = state.tokens
  for (let index = 2; index < tokens.length; index++) {
    const inline = tokens[index]!
    if (
      inline.type !== 'inline' ||
      tokens[index - 1]!.type !== 'paragraph_open' ||
      tokens[index - 2]!.type !== 'list_item_open'
    ) {
      continue
    }
    const first = inline.children?.[0]
    const match = first?.type === 'text' ? TASK_MARKER.exec(first.content) : null
    if (!first || !match) continue

    const done = match[1] !== ' '
    first.content = first.content.slice(match[0].length)
    inline.content = inline.content.slice(match[0].length)
    const box = new MarkdownIt.Token('html_inline', '', 0)
    box.content = done
      ? '<span class="amber-markdown__task amber-markdown__task--done" role="img" aria-label="Done"></span>'
      : '<span class="amber-markdown__task" role="img" aria-label="Not done"></span>'
    inline.children!.unshift(box)
    tokens[index - 2]!.attrJoin('class', 'amber-markdown__task-item')
  }
}

/**
 * Moves every heading one level down, so `#` is an h2: the page around the text, such as a page
 * header, owns the h1 (docs/amberui.md 4.19). `######` stays h6.
 */
function headingsBelowPageTitle(state: StateCore): void {
  for (const token of state.tokens) {
    if (token.type === 'heading_open' || token.type === 'heading_close') {
      token.tag = `h${Math.min(Number(token.tag.slice(1)) + 1, 6)}`
    }
  }
}

function createParser(): MarkdownItParser {
  // html: false shows raw HTML in the text as text, and markdown-it's own link check drops
  // javascript: and other unsafe link targets, so the output is safe to insert as HTML.
  const md = new MarkdownIt({ html: false, linkify: true, breaks: true, typographer: false })
  md.core.ruler.push('amber_task_lists', taskLists)
  md.core.ruler.push('amber_headings', headingsBelowPageTitle)

  const renderToken: RendererRule = (tokens, index, options, _env, self) =>
    self.renderToken(tokens, index, options)

  const linkOpen = md.renderer.rules.link_open ?? renderToken
  md.renderer.rules.link_open = (tokens, index, options, env, self) => {
    const token = tokens[index]!
    // Web links open in a new tab. Other links, such as an app's own paths, are left to the app.
    if (WEB_LINK.test(String(token.attrGet('href') ?? ''))) {
      token.attrSet('target', '_blank')
      token.attrSet('rel', 'noopener noreferrer')
    }
    return linkOpen(tokens, index, options, env, self)
  }

  const image = md.renderer.rules.image!
  md.renderer.rules.image = (tokens, index, options, env, self) => {
    tokens[index]!.attrSet('loading', 'lazy')
    return image(tokens, index, options, env, self)
  }

  // A wide table scrolls sideways in its own box instead of widening the page.
  md.renderer.rules.table_open = () => '<div class="amber-markdown__table"><table>\n'
  md.renderer.rules.table_close = () => '</table></div>\n'

  return md
}

let parser: MarkdownItParser | undefined

/** Markdown to safe HTML, as AmberMarkdown shows it. */
export function renderMarkdown(source: string): string {
  parser ??= createParser()
  return parser.render(source)
}
