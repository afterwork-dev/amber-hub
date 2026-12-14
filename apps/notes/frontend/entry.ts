import { createApp, h, type App } from 'vue'
import { AmberConfirmHost, AmberToastHost } from '@amber-hub/ui'
import amberStyles from '@amber-hub/ui/styles.css?inline'
import type { AppMount, AppUnmount } from '@amber-hub/app-sdk/frontend'
import shadowStyles from './shadow-styles.css?inline'
import NotesApp from './NotesApp.vue'
import { notesApi } from './notesApi'
import { memoryLocation } from './notesLocation'

let instance: App | null = null

export const mount: AppMount = (root, context) => {
  // The Hub's document styles don't cross the shadow boundary, so AmberUI's component styles are
  // inlined here. Its tokens are custom properties, which do inherit from the Hub.
  const style = document.createElement('style')
  style.textContent = `${amberStyles}\n${shadowStyles}`
  root.appendChild(style)

  const mountPoint = document.createElement('div')
  root.appendChild(mountPoint)

  // The toast and confirm hosts sit above the app, so its setup can call useToast() and
  // useConfirm().
  const api = notesApi(context.appId)
  const location = memoryLocation()
  instance = createApp({
    render: () =>
      h(AmberToastHost, null, () =>
        h(AmberConfirmHost, null, () => h(NotesApp, { location, api })),
      ),
  })
  instance.mount(mountPoint)
}

export const unmount: AppUnmount = (root) => {
  instance?.unmount()
  instance = null
  root.replaceChildren()
}
