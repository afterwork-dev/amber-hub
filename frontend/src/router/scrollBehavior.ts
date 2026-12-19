import type { RouterScrollBehavior } from 'vue-router'

/**
 * Back and forward return to where the page was. A new page, including an app's own new path
 * such as another note, starts at the top. A change of only the query or hash, such as an app
 * keeping its filter in the address, leaves the scroll alone.
 */
export const scrollBehavior: RouterScrollBehavior = (to, from, savedPosition) => {
  if (savedPosition) return savedPosition
  if (to.path === from.path) return false
  return { top: 0 }
}
