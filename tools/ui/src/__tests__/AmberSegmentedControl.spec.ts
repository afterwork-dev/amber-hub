import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AmberSegmentedControl, type AmberSegmentedItem } from '../index'
import { CalendarDays } from '../icons'

const periods: AmberSegmentedItem<string>[] = [
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
]

const Wrapper = defineComponent({
  props: {
    initial: { type: [String, Number], default: undefined },
    items: { type: Array as () => AmberSegmentedItem[], default: () => periods },
    disabled: Boolean,
  },
  setup(props) {
    const value = ref(props.initial)
    return () =>
      h(AmberSegmentedControl, {
        modelValue: value.value,
        'onUpdate:modelValue': (next: string | number) => (value.value = next),
        items: props.items,
        ariaLabel: 'Period',
        disabled: props.disabled,
      })
  },
})

function mountControl(props: Record<string, unknown> = {}) {
  return mount(Wrapper, { props, attachTo: document.body })
}

const segments = (wrapper: { findAll: (s: string) => { element: Element }[] }) =>
  wrapper.findAll('[role="radio"]').map((segment) => segment.element as HTMLButtonElement)

const checked = (wrapper: Parameters<typeof segments>[0]) =>
  segments(wrapper).map((segment) => segment.getAttribute('aria-checked'))

const tabStops = (wrapper: Parameters<typeof segments>[0]) =>
  segments(wrapper).map((segment) => segment.tabIndex)

function press(target: HTMLElement, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event
}

function warnings(spy: ReturnType<typeof vi.spyOn>) {
  return spy.mock.calls.map((call) => String(call[0]))
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('AmberSegmentedControl', () => {
  it('is a labelled radiogroup of radio segments', () => {
    const wrapper = mountControl({ initial: 'month' })
    const group = wrapper.find('[role="radiogroup"]')
    expect(group.attributes('aria-label')).toBe('Period')
    expect(group.classes()).toContain('amber-segmented')
    expect(segments(wrapper).map((segment) => segment.textContent?.trim())).toEqual([
      'Month',
      'Quarter',
      'Year',
    ])
    expect(segments(wrapper).every((segment) => segment.type === 'button')).toBe(true)
    wrapper.unmount()
  })

  it('checks the segment matching modelValue and only it is in the tab order', () => {
    const wrapper = mountControl({ initial: 'quarter' })
    expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
    expect(tabStops(wrapper)).toEqual([-1, 0, -1])
    expect(wrapper.findAll('.amber-segmented__segment--selected')).toHaveLength(1)
    wrapper.unmount()
  })

  it('puts the first enabled segment in the tab order when nothing is selected', () => {
    const wrapper = mountControl({
      items: [{ value: 'a', label: 'A', disabled: true }, ...periods],
    })
    expect(checked(wrapper)).toEqual(['false', 'false', 'false', 'false'])
    expect(tabStops(wrapper)).toEqual([-1, 0, -1, -1])
    expect(wrapper.find('.amber-segmented__indicator').exists()).toBe(false)
    wrapper.unmount()
  })

  it('selects on click and emits the value with its type', async () => {
    const wrapper = mount(AmberSegmentedControl, {
      props: {
        ariaLabel: 'Count',
        modelValue: 1,
        items: [
          { value: 1, label: 'One' },
          { value: 2, label: 'Two' },
        ],
      },
    })
    await wrapper.findAll('[role="radio"]')[1]?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])
  })

  it("doesn't emit for a click on the selected segment", async () => {
    const wrapper = mountControl({ initial: 'month' })
    const control = wrapper.findComponent({ name: 'AmberSegmentedControl' })
    await wrapper.findAll('[role="radio"]')[0]?.trigger('click')
    expect(control.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('moves selection and focus with the arrow keys, wrapping at both ends', async () => {
    const wrapper = mountControl({ initial: 'month' })
    const [month, quarter, year] = segments(wrapper) as [
      HTMLButtonElement,
      HTMLButtonElement,
      HTMLButtonElement,
    ]
    month.focus()
    expect(press(month, 'ArrowRight').defaultPrevented).toBe(true)
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
    expect(document.activeElement).toBe(quarter)
    expect(tabStops(wrapper)).toEqual([-1, 0, -1])
    press(quarter, 'ArrowDown')
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(year)
    press(year, 'ArrowRight')
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['true', 'false', 'false'])
    expect(document.activeElement).toBe(month)
    press(month, 'ArrowLeft')
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    press(year, 'ArrowUp')
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
    wrapper.unmount()
  })

  it('ignores other keys', () => {
    const wrapper = mountControl({ initial: 'month' })
    const [month] = segments(wrapper) as [HTMLButtonElement]
    expect(press(month, 'Home').defaultPrevented).toBe(false)
    expect(press(month, 'a').defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('skips disabled segments with the arrow keys and never selects them', async () => {
    const wrapper = mountControl({
      initial: 'month',
      items: [periods[0], { ...periods[1], disabled: true }, periods[2]],
    })
    const [month, quarter, year] = segments(wrapper) as [
      HTMLButtonElement,
      HTMLButtonElement,
      HTMLButtonElement,
    ]
    expect(quarter.disabled).toBe(true)
    press(month, 'ArrowRight')
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    expect(document.activeElement).toBe(year)
    quarter.click()
    await wrapper.vm.$nextTick()
    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    wrapper.unmount()
  })

  it('disables every segment when the control is disabled', () => {
    const wrapper = mountControl({ initial: 'month', disabled: true })
    expect(segments(wrapper).every((segment) => segment.disabled)).toBe(true)
    expect(wrapper.find('[role="radiogroup"]').attributes('aria-disabled')).toBe('true')
    wrapper.unmount()
  })

  it('renders an icon and labels icon-only segments with ariaLabel', () => {
    const wrapper = mountControl({
      initial: 'calendar',
      items: [
        { value: 'calendar', icon: CalendarDays, ariaLabel: 'Calendar' },
        { value: 'list', label: 'List', icon: CalendarDays },
      ],
    })
    const [iconOnly, withLabel] = wrapper.findAll('[role="radio"]')
    expect(iconOnly?.attributes('aria-label')).toBe('Calendar')
    expect(iconOnly?.classes()).toContain('amber-segmented__segment--icon-only')
    expect(iconOnly?.find('svg').attributes('aria-hidden')).toBe('true')
    expect(iconOnly?.find('svg').attributes('width')).toBe('20')
    expect(withLabel?.find('.amber-segmented__label').attributes('data-label')).toBe('List')
    wrapper.unmount()
  })

  it('uses 16px icons, the sm class and the block class', () => {
    const wrapper = mount(AmberSegmentedControl, {
      props: {
        ariaLabel: 'View',
        size: 'sm',
        block: true,
        items: [
          { value: 'a', label: 'A', icon: CalendarDays },
          { value: 'b', label: 'B' },
        ],
      },
    })
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['amber-segmented--sm', 'amber-segmented--block']),
    )
    expect(wrapper.find('svg').attributes('width')).toBe('16')
  })

  it('positions the sliding fill under the selected segment and animates only selection changes', async () => {
    const wrapper = mountControl({ initial: 'month' })
    const buttons = segments(wrapper)
    buttons.forEach((button, index) => {
      Object.defineProperty(button, 'offsetLeft', { value: 4 + index * 100 })
      Object.defineProperty(button, 'offsetWidth', { value: 100 })
    })
    const group = wrapper.find('[role="radiogroup"]')
    expect(group.classes()).not.toContain('amber-segmented--animated')
    await wrapper.findAll('[role="radio"]')[2]?.trigger('click')
    await wrapper.vm.$nextTick()
    const indicator = wrapper.find('.amber-segmented__indicator')
    expect(indicator.attributes('aria-hidden')).toBe('true')
    expect(indicator.attributes('style')).toContain('width: 100px')
    expect(indicator.attributes('style')).toContain('translateX(204px)')
    expect(group.classes()).toContain('amber-segmented--animated')
    wrapper.unmount()
  })

  it('warns without a group label', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(AmberSegmentedControl, { props: { items: periods } })
    expect(warnings(spy).some((w) => w.includes('requires an aria-label'))).toBe(true)
  })

  it('accepts aria-labelledby as the group label', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(AmberSegmentedControl, {
      props: { items: periods },
      attrs: { 'aria-labelledby': 'heading' },
    })
    expect(wrapper.attributes('aria-labelledby')).toBe('heading')
    expect(warnings(spy)).toEqual([])
  })

  it('warns for an icon-only segment without ariaLabel', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(AmberSegmentedControl, {
      props: {
        ariaLabel: 'View',
        items: [
          { value: 'a', icon: CalendarDays },
          { value: 'b', label: 'B' },
        ],
      },
    })
    expect(warnings(spy).some((w) => w.includes('icon-only segments require'))).toBe(true)
  })

  it.each([1, 6])('warns for %i items', (count) => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(AmberSegmentedControl, {
      props: {
        ariaLabel: 'View',
        items: Array.from({ length: count }, (_, index) => ({ value: index, label: `${index}` })),
      },
    })
    expect(warnings(spy).some((w) => w.includes('two to five items'))).toBe(true)
  })

  describe('selectOnPhone', () => {
    const categories: AmberSegmentedItem<string>[] = [
      { value: 'all', label: 'All' },
      { value: 'gold', label: 'Gold' },
      { value: 'collectible', label: 'Collectible' },
      { value: 'inheritance', label: 'Inheritance' },
    ]

    function stubPhone(initial: boolean) {
      const listeners: ((event: MediaQueryListEvent) => void)[] = []
      const list = {
        matches: initial,
        addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
          listeners.push(listener),
        removeEventListener: vi.fn(),
      }
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => {
          expect(query).toBe('(max-width: 767.98px)')
          return list
        }),
      )
      return (matches: boolean) => {
        list.matches = matches
        for (const listener of listeners) listener({ matches } as MediaQueryListEvent)
      }
    }

    function mountFilter(selectOnPhone = true) {
      const value = ref('all')
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(AmberSegmentedControl, {
              modelValue: value.value,
              'onUpdate:modelValue': (next: string | number) => (value.value = String(next)),
              items: categories,
              ariaLabel: 'Category',
              selectOnPhone,
            }),
        }),
        { attachTo: document.body },
      )
      return { wrapper, value }
    }

    afterEach(() => vi.unstubAllGlobals())

    it('renders a labelled select with the same items at phone width', async () => {
      stubPhone(true)
      const { wrapper, value } = mountFilter()
      await nextTick()
      expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false)
      const select = wrapper.get('select')
      expect(select.attributes('aria-label')).toBe('Category')
      expect(wrapper.findAll('option').map((option) => option.text())).toEqual([
        'All',
        'Gold',
        'Collectible',
        'Inheritance',
      ])
      ;(select.element as HTMLSelectElement).selectedIndex = 2
      await select.trigger('change')
      expect(value.value).toBe('collectible')
    })

    it('switches between segments and select as the viewport crosses phone width', async () => {
      const setPhone = stubPhone(false)
      const { wrapper } = mountFilter()
      await nextTick()
      expect(wrapper.find('[role="radiogroup"]').exists()).toBe(true)
      setPhone(true)
      await nextTick()
      expect(wrapper.find('select').exists()).toBe(true)
      setPhone(false)
      await nextTick()
      expect(wrapper.find('[role="radiogroup"]').exists()).toBe(true)
      expect(wrapper.find('select').exists()).toBe(false)
    })

    it('keeps the segments at phone width without selectOnPhone', async () => {
      stubPhone(true)
      const { wrapper } = mountFilter(false)
      await nextTick()
      expect(wrapper.find('[role="radiogroup"]').exists()).toBe(true)
    })
  })
})
