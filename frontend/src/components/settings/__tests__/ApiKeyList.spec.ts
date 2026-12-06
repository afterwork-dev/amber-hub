import { describe, it, expect } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import ApiKeyList from '../ApiKeyList.vue'
import { formatApiKeyDate } from '../../../utils/formatApiKey'

const DAY = 24 * 60 * 60 * 1000

const keys = [
  {
    id: 'k1',
    description: 'CI pipeline',
    createdAt: '2026-08-01T10:00:00.000Z',
    expiresAt: '2026-09-30T10:00:00.000Z',
  },
  {
    id: 'k2',
    description: '',
    createdAt: '2026-07-01T10:00:00.000Z',
    expiresAt: '2026-08-30T10:00:00.000Z',
  },
]

function mountList(props: Record<string, unknown> = {}) {
  return mount(ApiKeyList, {
    props: { apiKeys: keys, loading: false, error: null, ...props },
  })
}

function bodyRows(wrapper: VueWrapper) {
  return wrapper.findAll('tbody tr.amber-table__row')
}

function deleteButtons(wrapper: VueWrapper) {
  return wrapper
    .findAll('button')
    .filter((button) => String(button.attributes('aria-label') ?? '').startsWith('Delete key'))
}

describe('ApiKeyList states', () => {
  it('shows a loading placeholder while loading', () => {
    const wrapper = mountList({ loading: true, apiKeys: [] })

    const loading = wrapper.get('[aria-busy="true"]')
    expect(loading.text()).toContain('Loading your API keys')
    expect(bodyRows(wrapper)).toHaveLength(0)
  })

  it('shows an error with a Try again action that emits retry', async () => {
    const wrapper = mountList({ error: 'Your API keys could not be loaded.', apiKeys: [] })

    expect(wrapper.get('[role="alert"]').text()).toContain('could not be loaded')

    const retry = wrapper.findAll('button').find((button) => button.text() === 'Try again')
    await retry?.trigger('click')

    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('shows an empty state when there are no keys', () => {
    const wrapper = mountList({ apiKeys: [] })

    expect(wrapper.text()).toContain('No API keys yet')
    expect(wrapper.text()).toContain('Select “New” to create your first API key.')
    expect(bodyRows(wrapper)).toHaveLength(0)
  })
})

describe('ApiKeyList table', () => {
  it('renders one row per key with the four columns and a labelled actions column', () => {
    const wrapper = mountList()

    const headers = wrapper.findAll('thead th').map((th) => th.text())
    expect(headers).toEqual(['Description', 'Created', 'Expires', 'Status', 'Key actions'])
    expect(bodyRows(wrapper)).toHaveLength(2)
  })

  it('shows the placeholder for an empty description', () => {
    const wrapper = mountList()

    expect(wrapper.text()).toContain('No description')
    expect(wrapper.text()).toContain('CI pipeline')
  })

  it('formats the created and expires timestamps for the user', () => {
    const wrapper = mountList()

    expect(wrapper.text()).toContain(formatApiKeyDate(keys[0].createdAt))
    expect(wrapper.text()).toContain(formatApiKeyDate(keys[0].expiresAt))
  })
})

describe('ApiKeyList status', () => {
  const statusKeys = [
    {
      id: 'active',
      description: 'live',
      createdAt: new Date(Date.now() - DAY).toISOString(),
      expiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
    },
    {
      id: 'expired',
      description: 'stale',
      createdAt: new Date(Date.now() - 90 * DAY).toISOString(),
      expiresAt: new Date(Date.now() - DAY).toISOString(),
    },
  ]

  it('marks a future-expiry key Active and a past-expiry key Expired', () => {
    const wrapper = mountList({ apiKeys: statusKeys })

    const [active, expired] = wrapper.findAll('.amber-badge')
    expect(active?.text()).toBe('Active')
    expect(active?.classes()).toContain('amber-badge--success')
    expect(expired?.text()).toBe('Expired')
  })

  it('dims the expired row only', () => {
    const [activeRow, expiredRow] = bodyRows(mountList({ apiKeys: statusKeys }))

    expect(activeRow?.findAll('.amber-text-muted')).toHaveLength(0)
    expect(expiredRow?.findAll('.amber-text-muted').map((cell) => cell.text())).toEqual([
      'stale',
      formatApiKeyDate(statusKeys[1].createdAt),
      formatApiKeyDate(statusKeys[1].expiresAt),
    ])
  })
})

describe('ApiKeyList delete action', () => {
  it('offers a small delete button per row that emits delete with the row', async () => {
    const wrapper = mountList()
    const buttons = deleteButtons(wrapper)

    expect(buttons).toHaveLength(keys.length)
    expect(buttons[0].classes()).toContain('amber-icon-button--sm')

    await buttons[0].trigger('click')

    expect(wrapper.emitted('delete')?.[0]).toEqual([keys[0]])
  })

  it('labels each delete button with the key’s description', () => {
    const labels = deleteButtons(mountList()).map((button) => button.attributes('aria-label'))

    expect(labels).toContain('Delete key CI pipeline')
    expect(labels).toContain('Delete key No description')
  })
})
