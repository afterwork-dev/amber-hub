import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomePage from '../pages/home/HomePage.vue'
import DashboardPage from '../pages/home/DashboardPage.vue'
import AppViewPage from '../pages/home/AppViewPage.vue'
import SettingsPage from '../pages/settings/SettingsPage.vue'
import ApiKeyPage from '../pages/settings/ApiKeyPage.vue'
import RegisterPage from '../pages/register/RegisterPage.vue'
import LoginPage from '../pages/login/LoginPage.vue'
import { requireAuth } from './guards/requireAuth'
import { scrollBehavior } from './scrollBehavior'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: HomePage,
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'dashboard', component: DashboardPage },
      {
        // Everything after the app id is the app's own path (AppContext.path in the SDK).
        path: 'apps/:appId/:appPath(.*)?',
        name: 'app-view',
        component: AppViewPage,
        props: (route) => ({ appId: String(route.params.appId) }),
      },
    ],
  },
  {
    path: '/settings',
    component: SettingsPage,
    meta: { requiresAuth: true },
    children: [{ path: '', name: 'settings-api-key', component: ApiKeyPage }],
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterPage,
  },
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior,
})

router.beforeEach(requireAuth)

export default router
