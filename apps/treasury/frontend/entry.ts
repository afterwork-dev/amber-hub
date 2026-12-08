import { createApp, h, type App } from 'vue'
import { AmberToastHost } from '@amber-hub/ui'
import type { AppMount, AppUnmount } from '@amber-hub/app-sdk/frontend'
import amberStyles from '@amber-hub/ui/styles.css?inline'
import shadowStyles from './shadow-styles.css?inline'
import TreasuryApp from './TreasuryApp.vue'

let instance: App | null = null

export const mount: AppMount = (root) => {
  // AmberUI's component styles don't cross the shadow boundary, so the app brings its own copy.
  // The tokens they read are custom properties, which do, so they come from the Hub.
  const style = document.createElement('style')
  style.textContent = `${amberStyles}\n${shadowStyles}`
  root.appendChild(style)

  const mountPoint = document.createElement('div')
  root.appendChild(mountPoint)

  const host = root.host
  instance = createApp({
    render: () => h(AmberToastHost, null, { default: () => h(TreasuryApp, { host }) }),
  })
  instance.mount(mountPoint)
}

export const unmount: AppUnmount = (root) => {
  instance?.unmount()
  instance = null
  root.replaceChildren()
}
