/** Markdown that shows a stored picture, its file name (without the extension) as the alt text. */
export function pictureMarkdown(fileName: string, url: string): string {
  const alt = fileName.replace(/\.[^.]+$/, '').replace(/[[\]\\]/g, '\\$&') || 'Picture'
  return `![${alt}](${url})`
}

let uploads = 0

/** Stands in the text while a picture uploads: one of a kind, so it can be swapped out after. */
export function uploadPlaceholder(fileName: string): string {
  return `![Uploading ${fileName.replace(/[[\]\\]/g, '')}…](#upload-${++uploads})`
}

const PLACEHOLDER = /!\[Uploading [^\]]*…\]\(#upload-\d+\)\n?/g

/** The text without upload placeholders, as it should be saved. */
export function withoutPlaceholders(text: string): string {
  return text.replace(PLACEHOLDER, '')
}

/**
 * Puts blocks (such as pictures) in place of the selection, each on a line of its own. Returns
 * the new text and where the cursor goes: just after them.
 */
export function insertBlocks(
  text: string,
  start: number,
  end: number,
  blocks: string[],
): { text: string; cursor: number } {
  const before = text.slice(0, start)
  const after = text.slice(end)
  const lead = before === '' || before.endsWith('\n') ? '' : '\n'
  const trail = after.startsWith('\n') ? '' : '\n'
  const inserted = `${lead}${blocks.join('\n')}${trail}`
  return { text: before + inserted + after, cursor: before.length + inserted.length }
}
