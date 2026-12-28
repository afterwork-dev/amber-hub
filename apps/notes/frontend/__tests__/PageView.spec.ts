import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PageView from '../PageView.vue'
import { summary, withBody } from './fakes'

const open = (body: string, showBack = false) =>
  mount(PageView, { props: { page: withBody(summary('maths', ''), body), showBack } })

describe('PageView', () => {
  it('shows the title and the text formatted', () => {
    const wrapper = open('## Groups\n\nA *group* is a set.')
    expect(wrapper.find('h1').text()).toBe('Untitled')
    expect(wrapper.find('.notes-view__body h3').text()).toBe('Groups')
    expect(wrapper.find('em').text()).toBe('group')
  })

  it('says when the page is empty', () => {
    expect(open('  \n').text()).toContain('This page is empty')
  })

  it('passes on edit, new subpage, delete and back', async () => {
    const wrapper = open('x', true)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Edit')!
      .trigger('click')
    const items = wrapper.findAll('[role="menuitem"]')
    await items.find((b) => b.text() === 'New subpage')!.trigger('click')
    await items.find((b) => b.text() === 'Delete page')!.trigger('click')
    await wrapper.find('[aria-label="Back to pages"]').trigger('click')
    expect(Object.keys(wrapper.emitted())).toEqual(
      expect.arrayContaining(['edit', 'new-subpage', 'delete', 'back']),
    )
    expect(open('x').find('[aria-label="Back to pages"]').exists()).toBe(false)
  })
})
