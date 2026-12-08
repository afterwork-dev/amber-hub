import { describe, it, expect, afterEach } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { AmberMenu, AmberPageHeader } from '@amber-hub/ui'
import type { InvestmentIncomeEntry } from '../../shared/types'
import AssetDetail from '../AssetDetail.vue'

const march: InvestmentIncomeEntry = {
  id: 'entry-3',
  userId: 'user-1',
  payoutDate: '2026-03-01',
  amountCents: 1000,
  assetId: 'asset-1',
  createdAt: '2026-03-01T08:00:00.000Z',
}

const february: InvestmentIncomeEntry = {
  ...march,
  id: 'entry-2',
  payoutDate: '2026-02-20',
  amountCents: 450,
  createdAt: '2026-02-20T08:00:00.000Z',
}

const january: InvestmentIncomeEntry = {
  ...march,
  id: 'entry-1',
  payoutDate: '2026-01-15',
  amountCents: 550,
  createdAt: '2026-01-15T08:00:00.000Z',
}

let mounted: VueWrapper[] = []

// Attached, because the menus check focus and outside clicks against the document.
function mountDetail(props: Record<string, unknown> = {}) {
  const wrapper = mount(AssetDetail, {
    props: { name: 'Amundi MSCI World', transactions: [], ...props },
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return wrapper
}

afterEach(() => {
  mounted.forEach((wrapper) => wrapper.unmount())
  mounted = []
})

type Detail = ReturnType<typeof mountDetail>

function rowsOf(wrapper: Detail) {
  return wrapper
    .findAll('tbody tr')
    .filter((row) => row.find('.amber-empty-state').exists() === false)
}

function backButton(wrapper: Detail) {
  return wrapper.get('[aria-label="Back to assets"]')
}

/** The menus in the page header and on the rows, in document order. */
function menus(wrapper: Detail) {
  return wrapper.findAllComponents(AmberMenu)
}

function isOpen(menu: ReturnType<typeof menus>[number]): boolean {
  return menu.get('[role="menu"]').attributes('data-popover-open') !== undefined
}

describe('AssetDetail header', () => {
  it('names the asset in a single top-level heading', () => {
    const headings = mountDetail().findAll('h1')

    expect(headings).toHaveLength(1)
    expect(headings[0]?.text()).toBe('Amundi MSCI World')
  })

  it('renders exactly one page header, with a back button leading it', () => {
    const wrapper = mountDetail()
    const header = wrapper.getComponent(AmberPageHeader)

    expect(wrapper.findAllComponents(AmberPageHeader)).toHaveLength(1)
    expect(header.find('.amber-page-header__leading [aria-label="Back to assets"]').exists()).toBe(
      true,
    )
    expect(backButton(wrapper).element.tagName).toBe('BUTTON')
  })

  it('asks to go back rather than navigating away itself', async () => {
    const wrapper = mountDetail({ transactions: [march] })

    await backButton(wrapper).trigger('click')

    expect(wrapper.emitted('back')).toHaveLength(1)
  })

  it('keeps a very long asset name in the header, cut off on one line', () => {
    const wrapper = mountDetail({ name: 'A'.repeat(200) })

    expect(wrapper.find('h1').text()).toBe('A'.repeat(200))
    expect(wrapper.find('h1').classes()).toContain('amber-page-header__title')
    expect(backButton(wrapper).element.tagName).toBe('BUTTON')
  })
})

describe('AssetDetail transaction table', () => {
  it('lists one row per transaction', () => {
    expect(rowsOf(mountDetail({ transactions: [march, february, january] }))).toHaveLength(3)
  })

  it('shows each transaction’s payout date and amount', () => {
    const row = rowsOf(mountDetail({ transactions: [march] }))[0]

    expect(row?.text()).toContain('01.03.2026')
    expect(row?.text()).toContain('10,00 €')
  })

  it('heads its columns so each value is read with what it is', () => {
    const headers = mountDetail({ transactions: [march] })
      .findAll('th[scope="col"]')
      .map((th) => th.text())

    expect(headers).toEqual(['Payout date', 'Amount', 'Actions'])
  })

  it('never repeats the asset name on a row', () => {
    const wrapper = mountDetail({ transactions: [march, february] })

    for (const row of rowsOf(wrapper)) {
      expect(row.text()).not.toContain('Amundi MSCI World')
    }
  })

  it('renders the rows in the order it is given, sorting nothing itself', () => {
    const wrapper = mountDetail({ transactions: [march, february, january] })

    const rows = rowsOf(wrapper).map((row) => {
      const cells = row.findAll('th, td')
      return [cells[0]?.text(), cells[1]?.text()]
    })

    expect(rows).toEqual([
      ['01.03.2026', '10,00 €'],
      ['20.02.2026', '4,50 €'],
      ['15.01.2026', '5,50 €'],
    ])
  })

  it('aligns the amounts as numbers', () => {
    const wrapper = mountDetail({ transactions: [march] })
    const amount = wrapper.getComponent({ name: 'AmberTable' }).props('columns')[1]

    expect(amount).toMatchObject({ key: 'amountCents', numeric: true })
  })

  it('shows an amount to the cent, never rounded away', () => {
    const cents = { ...march, amountCents: 7 }

    expect(rowsOf(mountDetail({ transactions: [cents] }))[0]?.text()).toContain('0,07 €')
  })

  it('writes a large amount out in full, with a thousands separator', () => {
    const large = { ...march, amountCents: 123456 }

    expect(rowsOf(mountDetail({ transactions: [large] }))[0]?.text()).toContain('1.234,56 €')
  })

  it('explains an asset that has no transactions yet', () => {
    const wrapper = mountDetail()

    expect(wrapper.find('.amber-empty-state__title').text()).toBe('No transactions yet')
    expect(wrapper.text()).toContain('Payouts you record for this asset appear here.')
    expect(rowsOf(wrapper)).toHaveLength(0)
  })

  it('keeps the header and its back button available on an empty asset', () => {
    const wrapper = mountDetail()

    expect(wrapper.find('h1').text()).toBe('Amundi MSCI World')
    expect(backButton(wrapper).element.tagName).toBe('BUTTON')
  })

  it('names the table for assistive technology', () => {
    const caption = mountDetail({ transactions: [march] }).find('caption')

    expect(caption.text()).toBe('Transactions')
  })

  it('leaves a row inert, since a transaction opens nothing', () => {
    const wrapper = mountDetail({ transactions: [march] })

    expect(wrapper.getComponent({ name: 'AmberTable' }).props('interactive')).toBe(false)
    expect(rowsOf(wrapper)[0]?.find('.amber-table__row-link').exists()).toBe(false)
  })

  it('never leaves the area blank', () => {
    for (const props of [{}, { transactions: [march] }]) {
      expect(mountDetail(props).text().trim()).not.toBe('')
    }
  })

  it('scrolls the table inside the app rather than the page', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ ...march, id: `entry-${index}` }))
    const wrapper = mountDetail({ transactions: many })

    expect(rowsOf(wrapper)).toHaveLength(40)
    expect(wrapper.find('.investment-income-scroll table').exists()).toBe(true)
  })
})

describe('AssetDetail transaction actions', () => {
  function rowMenuButton(wrapper: Detail, index = 0) {
    const found = rowsOf(wrapper)[index]?.find('button[aria-haspopup="menu"]')
    if (!found?.exists()) throw new Error(`no actions button on row ${index}`)
    return found
  }

  it('offers actions on every transaction', () => {
    const wrapper = mountDetail({ transactions: [march, february, january] })

    expect(rowsOf(wrapper).filter((row) => row.find('button').exists())).toHaveLength(3)
  })

  it('names the row an actions button belongs to, so it is not one of three “more” buttons', () => {
    const wrapper = mountDetail({ transactions: [march] })

    const label = rowMenuButton(wrapper).attributes('aria-label')
    expect(label).toContain('01.03.2026')
    expect(label).toContain('10,00 €')
  })

  it('gives every row its own distinguishable actions button', () => {
    const wrapper = mountDetail({ transactions: [march, february] })

    const labels = [0, 1].map((index) => rowMenuButton(wrapper, index).attributes('aria-label'))

    expect(new Set(labels).size).toBe(2)
  })

  it('keeps the actions button operable by keyboard', () => {
    const wrapper = mountDetail({ transactions: [march] })

    expect(rowMenuButton(wrapper).element.tagName).toBe('BUTTON')
  })

  it('keeps the delete action closed until the menu is opened', () => {
    const wrapper = mountDetail({ transactions: [march] })

    expect(isOpen(menus(wrapper)[1]!)).toBe(false)
  })

  it('offers deleting that transaction once the menu is open', async () => {
    const wrapper = mountDetail({ transactions: [march] })

    await rowMenuButton(wrapper).trigger('click')
    await nextTick()

    const menu = menus(wrapper)[1]!
    expect(isOpen(menu)).toBe(true)
    expect(menu.get('[role="menuitem"]').text()).toBe('Delete')
  })

  it('asks the shell to delete that one transaction, deleting nothing itself', async () => {
    const wrapper = mountDetail({ transactions: [march, february] })
    await rowMenuButton(wrapper, 1).trigger('click')
    await nextTick()

    await menus(wrapper)[2]!.get('[role="menuitem"]').trigger('click')
    await nextTick()

    expect(wrapper.emitted('delete-transaction')).toEqual([['entry-2']])
  })

  it('shows no actions when there is no transaction to act on', () => {
    const wrapper = mountDetail()

    expect(menus(wrapper)).toHaveLength(1)
    expect(rowsOf(wrapper)).toHaveLength(0)
  })
})

describe('AssetDetail asset actions', () => {
  function assetMenuButton(wrapper: Detail) {
    return wrapper.get('[aria-label="Asset actions"]')
  }

  it('puts an asset actions button in the header', () => {
    const header = mountDetail().getComponent(AmberPageHeader)

    expect(header.find('.amber-page-header__actions [aria-label="Asset actions"]').exists()).toBe(
      true,
    )
  })

  it('keeps the asset action reachable when there are no transactions', () => {
    expect(mountDetail({ transactions: [] }).find('[aria-label="Asset actions"]').exists()).toBe(
      true,
    )
  })

  it('keeps the delete action closed until the menu is opened', () => {
    expect(isOpen(menus(mountDetail())[0]!)).toBe(false)
  })

  it('marks deleting the asset as destructive', () => {
    const item = menus(mountDetail())[0]!.get('[role="menuitem"]')

    expect(item.text()).toBe('Delete asset')
    expect(item.classes().join(' ')).toMatch(/destructive/)
  })

  it('asks the shell to delete the asset, deleting nothing itself', async () => {
    const wrapper = mountDetail({ transactions: [march] })
    await assetMenuButton(wrapper).trigger('click')
    await nextTick()

    await menus(wrapper)[0]!.get('[role="menuitem"]').trigger('click')
    await nextTick()

    expect(wrapper.emitted('delete-asset')).toHaveLength(1)
  })
})
