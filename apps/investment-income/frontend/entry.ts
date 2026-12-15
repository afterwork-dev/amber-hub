import { createApp, h, type App } from 'vue'
import { AmberToastHost } from '@amber-hub/ui'
import amberStyles from '@amber-hub/ui/styles.css?inline'
import type { AppMount, AppUnmount } from '@amber-hub/app-sdk/frontend'
import shadowStyles from './shadow-styles.css?inline'
import InvestmentIncomeApp from './InvestmentIncomeApp.vue'

let instance: App | null = null

export const mount: AppMount = (root, context) => {
  // The Hub's document styles don't cross the shadow boundary, so AmberUI's component styles are
  // inlined here. Its tokens are custom properties, which do inherit from the Hub.
  const style = document.createElement('style')
  style.textContent = `${amberStyles}\n${shadowStyles}`
  root.appendChild(style)

  const mountPoint = document.createElement('div')
  root.appendChild(mountPoint)

  // The toast host sits above the app, so the app's own setup can call useToast().
  instance = createApp({
    render: () =>
      h(AmberToastHost, null, () => h(InvestmentIncomeApp, { host: root.host, context })),
  })
  instance.mount(mountPoint)
}

export const unmount: AppUnmount = (root) => {
  instance?.unmount()
  instance = null
  root.replaceChildren()
}
