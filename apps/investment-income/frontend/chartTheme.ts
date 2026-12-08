import { tokens } from '@amber-hub/ui/tokens'

// A canvas can't read CSS custom properties, so the chart takes AmberUI's token values directly.
export const TEXT_COLOR = tokens['text-secondary']
export const GRID_COLOR = tokens.raised
// The Hub loads Inter at document level; a canvas inside the shadow root can still use it.
export const FONT_FAMILY = "'Inter Variable', system-ui, sans-serif"

export const INCOME_COLOR = tokens['accent-500']
