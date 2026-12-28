import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PageList from '../PageList.vue'
import { summary } from './fakes'

const pages = [summary('maths', 'Maths'), summary('algebra', 'Algebra', 'maths')]

function open(props: Partial<InstanceType<typeof PageList>['$props']> = {}) {
  return mount(PageList, {
    props: {
      pages,
      loading: false,
      error: null,
      activeId: null,
      compact: false,
      expanded: [],
      filter: '',
      ...props,
    },
  })
}

describe('PageList', () => {
  it('shows the pages as a tree and passes on a pick', async () => {
    const wrapper = open({ expanded: ['maths'], activeId: 'algebra' })
    expect(wrapper.findAll('.amber-tree__title').map((t) => t.text())).toEqual(['Maths', 'Algebra'])
    await wrapper.findAll('.amber-tree__label')[1]!.trigger('click')
    expect(wrapper.emitted('select')).toEqual([['algebra']])
  })

  it('shows matches with where they sit while filtering, or says there are none', async () => {
    const wrapper = open({ filter: 'alg' })
    expect(wrapper.find('.amber-tree__title').text()).toBe('Algebra')
    expect(wrapper.find('.amber-tree__description').text()).toBe('Maths')
    await wrapper.setProps({ filter: 'physics' })
    expect(wrapper.text()).toContain('No page title matches “physics”.')
  })

  it('shows loading, failure with a retry, and an empty notebook', async () => {
    expect(open({ loading: true }).text()).toContain('Loading pages…')
    const failed = open({ error: 'Your pages couldn’t be loaded.' })
    expect(failed.text()).toContain('Your pages couldn’t be loaded.')
    await failed
      .findAll('button')
      .find((b) => b.text() === 'Try again')!
      .trigger('click')
    expect(failed.emitted('retry')).toHaveLength(1)
    const empty = open({ pages: [] })
    expect(empty.text()).toContain('No pages yet')
    expect(empty.find('input').exists()).toBe(false)
  })

  it('starts a new page from a button, or an icon when space is short', async () => {
    const wide = open()
    await wide
      .findAll('button')
      .find((b) => b.text() === 'New page')!
      .trigger('click')
    expect(wide.emitted('create')).toHaveLength(1)
    const compact = open({ compact: true })
    await compact.find('[aria-label="New page"]').trigger('click')
    expect(compact.emitted('create')).toHaveLength(1)
  })
})
