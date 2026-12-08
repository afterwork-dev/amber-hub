import { tokens } from '@amber-hub/ui/tokens'
import type { Category } from '../shared/categories'

export const TEXT_COLOR = tokens['text-secondary']
export const GRID_COLOR = tokens.raised
// The Hub loads Inter at document level; charts draw on a canvas, so they name it themselves.
export const FONT_FAMILY = "'Inter Variable', Inter, system-ui, sans-serif"

export const NETWORTH_COLOR = tokens['accent-500']
export const ASSETS_COLOR = tokens.success
export const LIABILITIES_COLOR = tokens.error

export const CATEGORY_COLORS: Record<Category, string> = {
  commodities: '#42A5F5',
  stocks: '#66BB6A',
  bonds: '#AB47BC',
  cash: '#FF8C00',
  'real-estate': '#FFCA28',
}
