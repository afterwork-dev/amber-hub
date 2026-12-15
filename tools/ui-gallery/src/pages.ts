export type PageGroup = 'Foundations' | 'Components' | 'Layouts'

export interface GalleryPage {
  group: PageGroup
  title: string
  path: string
}

export const groups: readonly PageGroup[] = ['Foundations', 'Components', 'Layouts']

// The single list of gallery pages, in nav order. The router, the left nav and the smoke test
// all read from it.
export const pages: readonly GalleryPage[] = [
  { group: 'Foundations', title: 'Colour', path: '/foundations/colour' },
  { group: 'Foundations', title: 'Typography', path: '/foundations/typography' },
  { group: 'Foundations', title: 'Spacing & grid', path: '/foundations/spacing' },
  { group: 'Foundations', title: 'Radius', path: '/foundations/radius' },
  { group: 'Foundations', title: 'Elevation', path: '/foundations/elevation' },
  { group: 'Foundations', title: 'Focus', path: '/foundations/focus' },
  { group: 'Foundations', title: 'Motion', path: '/foundations/motion' },
  { group: 'Foundations', title: 'Icons', path: '/foundations/icons' },
  { group: 'Components', title: 'Buttons', path: '/components/buttons' },
  { group: 'Components', title: 'Text input & select', path: '/components/text-input' },
  { group: 'Components', title: 'Switch, checkbox & radio', path: '/components/selection' },
  { group: 'Components', title: 'Card, badge & feedback', path: '/components/card-feedback' },
  { group: 'Components', title: 'Dialog', path: '/components/dialog' },
  { group: 'Components', title: 'Top bar & drawer', path: '/components/navigation' },
  { group: 'Components', title: 'Table', path: '/components/table' },
  { group: 'Components', title: 'Toast', path: '/components/toast' },
  { group: 'Components', title: 'Menu', path: '/components/menu' },
  { group: 'Components', title: 'Segmented control', path: '/components/segmented-control' },
  { group: 'Components', title: 'Page header', path: '/components/page-header' },
  { group: 'Components', title: 'Markdown', path: '/components/markdown' },
  { group: 'Components', title: 'Tree', path: '/components/tree' },
  { group: 'Layouts', title: 'App shell', path: '/layouts/app-shell' },
  { group: 'Layouts', title: 'Dashboard', path: '/layouts/dashboard' },
  { group: 'Layouts', title: 'Form', path: '/layouts/form' },
  { group: 'Layouts', title: 'App view', path: '/layouts/app-view' },
]
