import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { AmberTable, type AmberTableColumn, type AmberTableSort } from '../index'

interface Entry {
  id: number
  name: string
  amountCents: number | null
  location: string
}

const rows: Entry[] = [
  { id: 1, name: 'Gold bar', amountCents: 250000, location: 'Safe' },
  { id: 2, name: 'Coin', amountCents: 9000, location: 'Bank' },
  { id: 3, name: 'Watch', amountCents: null, location: 'Home' },
]

const columns: AmberTableColumn<Entry>[] = [
  { key: 'name', title: 'Name', sortable: true },
  {
    key: 'amountCents',
    title: 'Value',
    numeric: true,
    sortable: true,
    value: (row) => (row.amountCents === null ? '' : `€${row.amountCents / 100}`),
  },
  { key: 'location', title: 'Location', hideBelow: 'phone' },
]

function mountTable(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  return mount(AmberTable, {
    props: { columns, rows, rowKey: 'id', caption: 'Entries', ...props },
    slots,
  } as never)
}

function bodyText(wrapper: ReturnType<typeof mountTable>, column: number) {
  return wrapper.findAll('tbody tr').map((row) => row.findAll('td')[column]?.text())
}

describe('AmberTable', () => {
  it('is a semantic table with a caption and column headers', () => {
    const wrapper = mountTable()
    expect(wrapper.classes()).toContain('amber-table')
    expect(wrapper.get('caption').text()).toBe('Entries')
    expect(wrapper.get('caption').classes()).not.toContain('amber-table__caption--hidden')
    const headers = wrapper.findAll('thead th')
    expect(headers.map((header) => header.text())).toEqual(['Name', 'Value', 'Location'])
    expect(headers.every((header) => header.attributes('scope') === 'col')).toBe(true)
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
  })

  it('marks the cells of a wrapping column, but never a numeric one or a header', () => {
    const wrapper = mountTable({
      columns: [{ ...columns[0], wrap: true }, { ...columns[1], wrap: true }, columns[2]],
    })
    const cells = wrapper.findAll('tbody tr')[0]!.findAll('td')
    expect(cells[0]!.classes()).toContain('amber-table__cell--wrap')
    expect(cells[1]!.classes()).not.toContain('amber-table__cell--wrap')
    expect(cells[2]!.classes()).not.toContain('amber-table__cell--wrap')
  })

  it('stacks rows on phones only when asked, labelling each cell and marking empty ones', () => {
    expect(mountTable().classes()).not.toContain('amber-table--stack-phone')
    const wrapper = mountTable({ stackOnPhone: true })
    expect(wrapper.classes()).toContain('amber-table--stack-phone')
    const cells = wrapper.findAll('tbody tr')[2]!.findAll('td')
    expect(cells.map((cell) => cell.attributes('data-label'))).toEqual([
      'Name',
      'Value',
      'Location',
    ])
    expect(cells[0]!.classes()).not.toContain('amber-table__cell--empty')
    expect(cells[1]!.classes()).toContain('amber-table__cell--empty')
  })

  it('never marks a cell empty when a slot renders it', () => {
    const wrapper = mountTable(
      { stackOnPhone: true },
      { 'cell-amountCents': () => h('span', 'n/a') },
    )
    const cell = wrapper.findAll('tbody tr')[2]!.findAll('td')[1]!
    expect(cell.text()).toBe('n/a')
    expect(cell.classes()).not.toContain('amber-table__cell--empty')
  })

  it('can hide the caption visually', () => {
    const wrapper = mountTable({ hideCaption: true })
    expect(wrapper.get('caption').classes()).toContain('amber-table__caption--hidden')
  })

  it('shows formatted values, the main column and numeric alignment', () => {
    const wrapper = mountTable()
    expect(bodyText(wrapper, 1)).toEqual(['€2500', '€90', ''])
    const first = wrapper.findAll('tbody tr')[0]!.findAll('td')
    expect(first[0]!.classes()).toContain('amber-table__cell--main')
    expect(first[1]!.classes()).toContain('amber-table__cell--numeric')
    expect(wrapper.findAll('thead th')[1]!.classes()).toContain('amber-table__cell--numeric')
    expect(first[2]!.classes()).toContain('amber-table__cell--hide-phone')
  })

  it('uses the column marked main', () => {
    const wrapper = mountTable({
      columns: [columns[1], { ...columns[0]!, main: true }],
    })
    const cells = wrapper.findAll('tbody tr')[0]!.findAll('td')
    expect(cells[0]!.classes()).not.toContain('amber-table__cell--main')
    expect(cells[1]!.classes()).toContain('amber-table__cell--main')
  })

  it('renders cell slots with the row and value', () => {
    const wrapper = mountTable(
      {},
      {
        'cell-name': ({ row, value }: { row: Entry; value: unknown }) =>
          h('a', { class: 'amber-table__row-link', href: `#${row.id}` }, String(value)),
      },
    )
    const link = wrapper.get('tbody tr td a')
    expect(link.attributes('href')).toBe('#1')
    expect(link.text()).toBe('Gold bar')
  })

  it('sorts by the raw value, toggles the order and sets aria-sort', async () => {
    const wrapper = mountTable()
    const valueHeader = () => wrapper.findAll('thead th')[1]!
    expect(valueHeader().attributes('aria-sort')).toBeUndefined()

    await valueHeader().get('button').trigger('click')
    expect(valueHeader().attributes('aria-sort')).toBe('ascending')
    expect(bodyText(wrapper, 0)).toEqual(['Coin', 'Gold bar', 'Watch'])
    expect(wrapper.emitted('update:sort')?.[0]).toEqual([{ key: 'amountCents', order: 'asc' }])

    await valueHeader().get('button').trigger('click')
    expect(valueHeader().attributes('aria-sort')).toBe('descending')
    // Missing values stay last.
    expect(bodyText(wrapper, 0)).toEqual(['Gold bar', 'Coin', 'Watch'])
  })

  it('sorts one column at a time, ascending first', async () => {
    const wrapper = mountTable({
      sort: { key: 'amountCents', order: 'desc' } satisfies AmberTableSort,
    })
    await wrapper.findAll('thead th')[0]!.get('button').trigger('click')
    expect(wrapper.emitted('update:sort')?.at(-1)).toEqual([{ key: 'name', order: 'asc' }])
  })

  it('follows a bound sort', async () => {
    const wrapper = mountTable({ sort: { key: 'name', order: 'desc' } })
    expect(bodyText(wrapper, 0)).toEqual(['Watch', 'Gold bar', 'Coin'])
    expect(wrapper.findAll('thead th')[0]!.get('button').classes()).toContain(
      'amber-table__sort--active',
    )
    await wrapper.setProps({ sort: null })
    expect(bodyText(wrapper, 0)).toEqual(['Gold bar', 'Coin', 'Watch'])
  })

  it('has no sort button on unsortable columns', () => {
    expect(mountTable().findAll('thead th')[2]!.find('button').exists()).toBe(false)
  })

  it('adds a row actions column with a screen-reader label', () => {
    const wrapper = mountTable(
      { actionsLabel: 'Row actions' },
      {
        actions: ({ row }: { row: Entry }) =>
          h('button', { 'aria-label': `Delete ${row.name}` }, 'x'),
      },
    )
    const header = wrapper.findAll('thead th').at(-1)!
    expect(header.get('.amber-table__visually-hidden').text()).toBe('Row actions')
    expect(
      wrapper.findAll('tbody tr')[1]!.get('.amber-table__actions button').attributes('aria-label'),
    ).toBe('Delete Coin')
  })

  it('marks selected rows and makes rows interactive on request', () => {
    const wrapper = mountTable({ selectedKeys: [2], interactive: true })
    expect(wrapper.classes()).toContain('amber-table--interactive')
    const selected = wrapper
      .findAll('tbody tr')
      .map((row) => row.classes().includes('amber-table__row--selected'))
    expect(selected).toEqual([false, true, false])
  })

  it('accepts a row key function', () => {
    const wrapper = mountTable({
      rowKey: (row: Entry) => `entry-${row.id}`,
      selectedKeys: ['entry-3'],
    })
    expect(wrapper.findAll('tbody tr')[2]!.classes()).toContain('amber-table__row--selected')
  })

  it('renders a footer row by column', () => {
    const wrapper = mountTable({ footer: { name: 'Total', amountCents: '€2590' } })
    const cells = wrapper.findAll('tfoot td')
    expect(cells.map((cell) => cell.text())).toEqual(['Total', '€2590', ''])
    expect(cells[1]!.classes()).toContain('amber-table__cell--numeric')
  })

  it('shows five skeleton rows while loading with no data', () => {
    const wrapper = mountTable({ rows: [], loading: true, footer: { name: 'Total' } })
    const cell = wrapper.get('tbody td')
    expect(cell.attributes('colspan')).toBe('3')
    expect(cell.get('.amber-skeleton').attributes('aria-busy')).toBe('true')
    expect(cell.findAll('.amber-table__skeleton-row')).toHaveLength(5)
    expect(wrapper.find('tfoot').exists()).toBe(false)
  })

  it('shows a 16px spinner in the header while refreshing', () => {
    const wrapper = mountTable({ loading: true })
    const spinner = wrapper.get('thead th:last-child .amber-table__refresh')
    expect(spinner.classes()).toContain('amber-spinner--16')
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(mountTable().find('.amber-table__refresh').exists()).toBe(false)
  })

  it('puts the refresh spinner in the actions header when there is one', () => {
    const wrapper = mountTable({ loading: true }, { actions: () => h('button', 'x') })
    expect(wrapper.findAll('.amber-table__refresh')).toHaveLength(1)
    expect(wrapper.find('.amber-table__header--actions .amber-table__refresh').exists()).toBe(true)
  })

  it('shows an empty state across all columns', () => {
    const wrapper = mountTable(
      { rows: [], emptyTitle: 'No entries yet', emptyDescription: 'Add one.' },
      { actions: () => h('button', 'x') },
    )
    expect(wrapper.get('tbody td').attributes('colspan')).toBe('4')
    expect(wrapper.get('.amber-empty-state__title').text()).toBe('No entries yet')
    expect(wrapper.get('.amber-empty-state__description').text()).toBe('Add one.')
  })

  it('takes a custom empty slot', () => {
    const wrapper = mountTable({ rows: [] }, { empty: () => h('p', 'Nothing matches') })
    expect(wrapper.get('tbody td').text()).toBe('Nothing matches')
  })

  it('shows an error with a "Try again" ghost button that emits retry', async () => {
    const wrapper = mountTable({ error: 'Could not load entries.', loading: true })
    const message = wrapper.get('tbody .amber-status-message')
    expect(message.attributes('role')).toBe('alert')
    expect(message.text()).toContain('Could not load entries.')
    const button = wrapper.get('tbody .amber-button')
    expect(button.text()).toBe('Try again')
    expect(button.classes()).toContain('amber-button--ghost')
    await button.trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })
})
