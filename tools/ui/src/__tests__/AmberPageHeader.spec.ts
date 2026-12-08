import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { AmberPageHeader } from '../index'

describe('AmberPageHeader', () => {
  it('renders the title as an h1 in a header', () => {
    const wrapper = mount(AmberPageHeader, { props: { title: 'Treasury' } })
    expect(wrapper.element.tagName).toBe('HEADER')
    expect(wrapper.classes()).toEqual(['amber-page-header'])
    const title = wrapper.get('h1.amber-page-header__title')
    expect(title.text()).toBe('Treasury')
  })

  it('uses an h2 for level 2 and a title slot over the prop', () => {
    const wrapper = mount(AmberPageHeader, {
      props: { title: 'Ignored', level: 2 },
      slots: { title: 'Gold bar' },
    })
    expect(wrapper.find('h1').exists()).toBe(false)
    expect(wrapper.get('h2.amber-page-header__title').text()).toBe('Gold bar')
  })

  it('renders leading before the title and actions after it, only when given', () => {
    const wrapper = mount(AmberPageHeader, {
      props: { title: 'Gold bar' },
      slots: { leading: 'Back', actions: 'New' },
    })
    const children = [...wrapper.element.children].map((child) => child.className)
    expect(children).toEqual([
      'amber-page-header__leading',
      'amber-page-header__title',
      'amber-page-header__actions',
    ])
    const bare = mount(AmberPageHeader, { props: { title: 'Treasury' } })
    expect(bare.find('.amber-page-header__leading').exists()).toBe(false)
    expect(bare.find('.amber-page-header__actions').exists()).toBe(false)
  })
})
