import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useConfirm, useToast } from '@amber-hub/ui'
import App from '../App.vue'

vi.mock('../composables/useSessionGuard', () => ({
  useSessionGuard: () => ({ checkSession: vi.fn() }),
}))

describe('App', () => {
  it('gives every page the AmberUI toast and confirm hosts', () => {
    let toast: unknown
    let confirm: unknown
    const Page = defineComponent({
      setup() {
        toast = useToast()
        confirm = useConfirm()
        return () => h('p', 'page')
      },
    })

    mount(App, {
      global: { stubs: { 'v-app': { template: '<div><slot /></div>' }, 'router-view': Page } },
    })

    expect(toast).toHaveProperty('show')
    expect(confirm).toBeTypeOf('function')
  })
})
