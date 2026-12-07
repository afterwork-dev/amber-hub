import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, type Ref } from 'vue'
import AppFrontendHost from '../AppFrontendHost.vue'

vi.mock('../../../composables/useAppFrontendLoader', () => ({
  useAppFrontendLoader: vi.fn(),
}))

import { useAppFrontendLoader } from '../../../composables/useAppFrontendLoader'

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

describe('AppFrontendHost', () => {
  let load: ReturnType<typeof vi.fn>
  let unload: ReturnType<typeof vi.fn>
  let loading: Ref<boolean>
  let error: Ref<string | null>

  beforeEach(() => {
    vi.clearAllMocks()
    load = vi.fn().mockResolvedValue(undefined)
    unload = vi.fn().mockResolvedValue(undefined)
    loading = ref(false)
    error = ref(null)
    vi.mocked(useAppFrontendLoader).mockReturnValue({ load, unload, loading, error })
  })

  it('shows a centred AmberUI loading state while the load is pending', async () => {
    loading.value = true
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const status = wrapper.get('[role="status"]')
    expect(status.classes()).toContain('amber-loading-state')
    expect(status.find('.amber-spinner--32').exists()).toBe(true)
    expect(status.text()).toBe('Loading…')
  })

  it('names the app in the loading state when its name is given', async () => {
    loading.value = true
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js', appName: 'Widget' },
    })
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toBe('Loading Widget…')
  })

  it("passes the component's own container element to the loader and calls load with appId/entry", async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const containerArg = vi.mocked(useAppFrontendLoader).mock
      .calls[0]?.[0] as Ref<HTMLElement | null>
    expect(containerArg.value).toBeInstanceOf(HTMLElement)
    expect(wrapper.element.contains(containerArg.value)).toBe(true)
    expect(load).toHaveBeenCalledWith('widget-app', 'frontend/index.js')
  })

  it('renders an AmberUI error message instead of a blank container on failure', async () => {
    error.value = 'Failed to load app frontend'
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const message = wrapper.get('.amber-status-message--error')
    expect(message.attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Failed to load app frontend')
  })

  it('calls unmount when the component unmounts', async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    wrapper.unmount()

    expect(unload).toHaveBeenCalledTimes(1)
  })
})
