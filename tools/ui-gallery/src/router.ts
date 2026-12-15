import { createRouter, createWebHistory, type RouteComponent } from 'vue-router'
import { pages } from './pages'

const components: Record<string, () => Promise<RouteComponent>> = {
  '/foundations/colour': () => import('./pages/ColourPage.vue'),
  '/foundations/typography': () => import('./pages/TypographyPage.vue'),
  '/foundations/spacing': () => import('./pages/SpacingPage.vue'),
  '/foundations/radius': () => import('./pages/RadiusPage.vue'),
  '/foundations/elevation': () => import('./pages/ElevationPage.vue'),
  '/foundations/focus': () => import('./pages/FocusPage.vue'),
  '/foundations/motion': () => import('./pages/MotionPage.vue'),
  '/foundations/icons': () => import('./pages/IconsPage.vue'),
  '/components/buttons': () => import('./pages/ButtonsPage.vue'),
  '/components/text-input': () => import('./pages/TextInputPage.vue'),
  '/components/selection': () => import('./pages/SelectionControlsPage.vue'),
  '/components/card-feedback': () => import('./pages/CardFeedbackPage.vue'),
  '/components/dialog': () => import('./pages/DialogPage.vue'),
  '/components/navigation': () => import('./pages/NavigationPage.vue'),
  '/components/toast': () => import('./pages/ToastPage.vue'),
  '/components/menu': () => import('./pages/MenuPage.vue'),
  '/components/segmented-control': () => import('./pages/SegmentedControlPage.vue'),
  '/components/page-header': () => import('./pages/PageHeaderPage.vue'),
  '/components/markdown': () => import('./pages/MarkdownPage.vue'),
  '/components/tree': () => import('./pages/TreePage.vue'),
  '/layouts/app-view': () => import('./pages/AppViewPage.vue'),
  '/layouts/app-shell': () => import('./pages/AppShellPage.vue'),
  '/layouts/dashboard': () => import('./pages/DashboardPage.vue'),
  '/layouts/form': () => import('./pages/FormPage.vue'),
  '/components/table': () => import('./pages/TablePage.vue'),
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/foundations/colour' },
    ...pages.map((page) => {
      const component = components[page.path]
      if (!component) throw new Error(`No component for gallery page ${page.path}`)
      return { path: page.path, component, meta: { title: page.title } }
    }),
  ],
})

export default router
