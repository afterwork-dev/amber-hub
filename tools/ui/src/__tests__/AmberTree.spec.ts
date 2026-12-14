import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { AmberTree, type AmberTreeItem } from '../index'

const items: AmberTreeItem[] = [
  {
    id: 'maths',
    label: 'Maths',
    children: [
      { id: 'algebra', label: 'Algebra', children: [{ id: 'groups', label: 'Groups' }] },
      { id: 'analysis', label: 'Analysis' },
    ],
  },
  { id: 'reading', label: 'Reading list', description: 'Books' },
]

const titles = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('.amber-tree__title').map((title) => title.text())

describe('AmberTree', () => {
  it('lists the top level only until an entry is opened', () => {
    const wrapper = mount(AmberTree, { props: { items, ariaLabel: 'Pages' } })
    expect(wrapper.element.tagName).toBe('UL')
    expect(wrapper.attributes('aria-label')).toBe('Pages')
    expect(titles(wrapper)).toEqual(['Maths', 'Reading list'])
    expect(wrapper.find('[role="group"]').exists()).toBe(false)
  })

  it('shows the children of the open entries, indented one level each', () => {
    const wrapper = mount(AmberTree, { props: { items, expanded: ['maths', 'algebra'] } })
    expect(titles(wrapper)).toEqual(['Maths', 'Algebra', 'Groups', 'Analysis', 'Reading list'])
    const levels = wrapper
      .findAll('.amber-tree__row')
      .map((row) => (row.element as HTMLElement).style.getPropertyValue('--amber-tree-level'))
    expect(levels).toEqual(['0', '1', '2', '1', '0'])
    expect(wrapper.findAll('[role="group"]')).toHaveLength(2)
  })

  it('ignores an open id whose entry has no children', () => {
    const wrapper = mount(AmberTree, { props: { items, expanded: ['reading'] } })
    expect(wrapper.find('[role="group"]').exists()).toBe(false)
  })

  it('gives entries with children a labelled toggle, and the others an empty box', () => {
    const wrapper = mount(AmberTree, { props: { items, expanded: ['maths'] } })
    const toggles = wrapper.findAll('.amber-tree__toggle')
    expect(toggles.map((toggle) => toggle.attributes('aria-label'))).toEqual([
      'Collapse Maths',
      'Expand Algebra',
    ])
    expect(toggles.map((toggle) => toggle.attributes('aria-expanded'))).toEqual(['true', 'false'])
    expect(toggles[0]!.classes()).toContain('amber-tree__toggle--expanded')
    expect(toggles[0]!.attributes('type')).toBe('button')
    expect(wrapper.findAll('.amber-tree__spacer')).toHaveLength(2)
  })

  it('leaves out the empty boxes in a list with no nesting at all', () => {
    const nested = mount(AmberTree, { props: { items } })
    expect(nested.classes()).not.toContain('amber-tree--flat')
    const flat = mount(AmberTree, { props: { items: [items[1]!, { id: 'x', label: 'X' }] } })
    expect(flat.classes()).toContain('amber-tree--flat')
  })

  it('opens and closes entries through v-model:expanded', async () => {
    const wrapper = mount(AmberTree, {
      props: {
        items,
        expanded: ['maths'],
        'onUpdate:expanded': (value: string[]) => wrapper.setProps({ expanded: value }),
      },
    })
    await wrapper.find('[aria-label="Expand Algebra"]').trigger('click')
    expect(wrapper.emitted('update:expanded')![0]).toEqual([['maths', 'algebra']])
    expect(titles(wrapper)).toContain('Groups')

    await wrapper.find('[aria-label="Collapse Maths"]').trigger('click')
    expect(wrapper.emitted('update:expanded')![1]).toEqual([['algebra']])
    expect(titles(wrapper)).toEqual(['Maths', 'Reading list'])
  })

  it('keeps its own open state when the caller does not bind it', async () => {
    const wrapper = mount(AmberTree, { props: { items } })
    await wrapper.find('[aria-label="Expand Maths"]').trigger('click')
    expect(titles(wrapper)).toEqual(['Maths', 'Algebra', 'Analysis', 'Reading list'])
  })

  it('emits select with the id of a picked entry, at any depth, without opening it', async () => {
    const wrapper = mount(AmberTree, { props: { items, expanded: ['maths', 'algebra'] } })
    const labels = wrapper.findAll('.amber-tree__label')
    await labels[0]!.trigger('click')
    await labels[2]!.trigger('click')
    expect(wrapper.emitted('select')).toEqual([['maths'], ['groups']])
    expect(wrapper.emitted('update:expanded')).toBeUndefined()
    expect(labels[0]!.attributes('type')).toBe('button')
  })

  it('marks the active entry', () => {
    const wrapper = mount(AmberTree, {
      props: { items, expanded: ['maths'], activeId: 'analysis' },
    })
    const active = wrapper.findAll('.amber-tree__row--active')
    expect(active).toHaveLength(1)
    expect(active[0]!.text()).toBe('Analysis')
    expect(wrapper.findAll('[aria-current="page"]').map((label) => label.text())).toEqual([
      'Analysis',
    ])
  })

  it('shows a description as a second line', () => {
    const wrapper = mount(AmberTree, { props: { items } })
    expect(wrapper.findAll('.amber-tree__description').map((line) => line.text())).toEqual([
      'Books',
    ])
  })
})
