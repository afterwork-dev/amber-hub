import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { AmberMarkdown } from '../index'
import { renderMarkdown } from '../components/markdown'

describe('renderMarkdown', () => {
  it('renders CommonMark blocks and inline formatting', () => {
    const html = renderMarkdown(
      '# Title\n\nSome **bold**, *italic*, ~~gone~~ and `code`.\n\n- one\n- two\n\n> quoted\n\n---',
    )
    expect(html).toContain('<h2>Title</h2>')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<s>gone</s>')
    expect(html).toContain('<code>code</code>')
    expect(html).toContain('<ul>\n<li>one</li>\n<li>two</li>\n</ul>')
    expect(html).toContain('<blockquote>\n<p>quoted</p>\n</blockquote>')
    expect(html).toContain('<hr>')
  })

  it('moves headings one level down, so the page title keeps the only h1', () => {
    const html = renderMarkdown('# One\n## Two\n### Three\n##### Five\n###### Six')
    expect(html).toBe('<h2>One</h2>\n<h3>Two</h3>\n<h4>Three</h4>\n<h6>Five</h6>\n<h6>Six</h6>\n')
  })

  it('keeps a line break in the text as a line break', () => {
    expect(renderMarkdown('first\nsecond')).toBe('<p>first<br>\nsecond</p>\n')
  })

  it('shows raw HTML as text', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('drops unsafe link and image targets', () => {
    const html = renderMarkdown('[click](javascript:alert(1)) ![x](vbscript:run)')
    expect(html).not.toContain('href="javascript')
    expect(html).not.toContain('src="vbscript')
  })

  it('opens web links in a new tab and leaves other links alone', () => {
    const html = renderMarkdown(
      '[web](https://example.com) [note](/apps/notes/n/abc) https://amber.example',
    )
    expect(html).toContain(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">web</a>',
    )
    expect(html).toContain('<a href="/apps/notes/n/abc">note</a>')
    expect(html).toContain(
      '<a href="https://amber.example" target="_blank" rel="noopener noreferrer">https://amber.example</a>',
    )
  })

  it('loads images lazily', () => {
    expect(renderMarkdown('![Chart](/files/chart.png)')).toContain(
      '<img src="/files/chart.png" alt="Chart" loading="lazy">',
    )
  })

  it('wraps tables in a box that scrolls sideways and keeps column alignment', () => {
    const html = renderMarkdown('| Year | Value |\n| --- | ---: |\n| 1 | 1.060 |')
    expect(html.startsWith('<div class="amber-markdown__table"><table>')).toBe(true)
    expect(html.trimEnd().endsWith('</table></div>')).toBe(true)
    expect(html).toContain('<th style="text-align:right">Value</th>')
  })

  it('turns [ ] and [x] list items into task items', () => {
    const html = renderMarkdown('- [ ] read chapter 3\n- [x] watch lesson 2\n- plain item')
    expect(html).toContain(
      '<li class="amber-markdown__task-item"><span class="amber-markdown__task" role="img" aria-label="Not done"></span>read chapter 3</li>',
    )
    expect(html).toContain(
      '<li class="amber-markdown__task-item"><span class="amber-markdown__task amber-markdown__task--done" role="img" aria-label="Done"></span>watch lesson 2</li>',
    )
    expect(html).toContain('<li>plain item</li>')
  })

  it('leaves [x] alone outside a list item start', () => {
    expect(renderMarkdown('[x] not a task')).toBe('<p>[x] not a task</p>\n')
    expect(renderMarkdown('- see [x] here')).toContain('<li>see [x] here</li>')
  })
})

describe('AmberMarkdown', () => {
  it('renders its source and updates when it changes', async () => {
    const wrapper = mount(AmberMarkdown, { props: { source: '# Notes' } })
    expect(wrapper.classes()).toContain('amber-markdown')
    expect(wrapper.find('h2').text()).toBe('Notes')
    await wrapper.setProps({ source: 'Just text' })
    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('p').text()).toBe('Just text')
  })

  it('renders nothing for an empty source', () => {
    const wrapper = mount(AmberMarkdown, { props: { source: '' } })
    expect(wrapper.element.innerHTML).toBe('')
  })
})
