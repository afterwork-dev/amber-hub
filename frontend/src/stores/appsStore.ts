import { defineStore } from 'pinia'
import { listApps, type AppMetadata } from '../services/appService'

/** Where apps that don't name a section go. */
const DEFAULT_SECTION = 'Apps'

export interface AppSection {
  label: string
  apps: AppMetadata[]
}

interface AppsState {
  loading: boolean
  apps: AppMetadata[]
  error: string | null
}

export const useAppsStore = defineStore('apps', {
  state: (): AppsState => ({
    loading: false,
    apps: [],
    error: null,
  }),
  getters: {
    appFor: (state) => (appId: string): AppMetadata | undefined =>
      state.apps.find((app) => app.id === appId),
    /** The apps grouped by section: sections by name, with the default one last. */
    sections: (state): AppSection[] => {
      const byLabel = new Map<string, AppMetadata[]>()
      for (const app of state.apps) {
        const label = app.section ?? DEFAULT_SECTION
        byLabel.set(label, [...(byLabel.get(label) ?? []), app])
      }
      const isDefault = (section: AppSection) => Number(section.label === DEFAULT_SECTION)
      return [...byLabel]
        .map(([label, apps]) => ({ label, apps }))
        .sort((a, b) => isDefault(a) - isDefault(b) || a.label.localeCompare(b.label))
    },
  },
  actions: {
    async load(): Promise<void> {
      this.loading = true
      this.error = null

      try {
        this.apps = await listApps()
      } catch (error) {
        this.apps = []
        this.error = error instanceof Error ? error.message : 'Failed to load apps'
      } finally {
        this.loading = false
      }
    },
  },
})
