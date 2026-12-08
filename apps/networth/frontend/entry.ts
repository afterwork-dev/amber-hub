import { createApp, h, type App } from 'vue'
import { AmberToastHost } from '@amber-hub/ui'
import amberStyles from '@amber-hub/ui/styles.css?inline'
import type { AppMount, AppUnmount } from '@amber-hub/app-sdk/frontend'
import shadowStyles from './shadow-styles.css?inline'
import NetworthApp from './NetworthApp.vue'

let instance: App | null = null

export const mount: AppMount = (root) => {
  // AmberUI's component styles are plain global CSS, which a shadow root only sees when they are
  // inside it. The tokens they read are custom properties, which the Hub's document passes in.
  const style = document.createElement('style')
  style.textContent = `${amberStyles}\n${shadowStyles}`
  root.appendChild(style)

  const mountPoint = document.createElement('div')
  root.appendChild(mountPoint)

  instance = createApp({
    render: () => h(AmberToastHost, null, () => h(NetworthApp, { host: root.host })),
  })
  instance.mount(mountPoint)
}

export const unmount: AppUnmount = (root) => {
  instance?.unmount()
  instance = null
  root.replaceChildren()
}
