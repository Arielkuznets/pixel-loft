import type { ThemeColors } from 'claude-code'

import { makeColors } from './make-colors.js'

export type Palette = {
  // The sidebar, the page, cards, then the message box and menus, darkest first
  surfaces: readonly [string, string, string, string]
  text: string
  soft: string
  muted: string
  // Links, headings, focus and frames
  accent: string
  blue: string
  cyan: string
  green: string
  yellow: string
  orange: string
  red: string
  purple: string
  // The strongest of its colors, for small things
  status: string
  // Frames and rules
  line: string
  // The small labels over messages, as a code comment
  comment: string
  // Behind the person's own messages
  bubble: string
  bubbleInk: string
  // By one of the names the app has for a code theme: it passes over any other
  codeTheme: string
  // The code theme's own background, which the app fills a code block with
  sheet: string
  // Behind the tab over a code block, a step darker than the code
  strip: string
}

// Black and plain grays, with the companion's orange for what matters: the person's own words, the message box, headings
// and the status line
export const PALETTE: Palette = {
  surfaces: ['#0a0a0a', '#121212', '#262322', '#3c2e28'],
  text: '#f0eeec',
  soft: '#d2cfcc',
  muted: '#b3aeaa',
  accent: '#ee8f6a',
  blue: '#86b7e8',
  cyan: '#7cc9bb',
  green: '#93c47d',
  yellow: '#e2c08d',
  orange: '#ee8f6a',
  red: '#f5808a',
  purple: '#c9a3d4',
  status: '#d97757',
  line: '#5c4a42',
  comment: '#a39e9a',
  // A quieter shade of it, which many lines of words can sit on
  bubble: '#8c4a35',
  bubbleInk: '#fdf1eb',
  // The nearest of them to a code editor's own dark theme: its colors, on a gray that stands out from the page
  codeTheme: 'slack-dark',
  sheet: '#222222',
  strip: '#181818',
}

const { theme, problems } = makeColors({
  label: 'Pixel Loft',
  only: 'dark',
  // Stronger borders and focus rings
  contrast: 'more',
  codeTheme: { dark: PALETTE.codeTheme },
  dark: {
    roles: { accent: PALETTE.accent, danger: PALETTE.red, success: PALETTE.green, warning: PALETTE.yellow, pro: PALETTE.purple },
    gray: {
      anchors: {
        'surface-0': PALETTE.surfaces[0],
        'surface-1': PALETTE.surfaces[1],
        'surface-2': PALETTE.surfaces[2],
        'surface-3': PALETTE.surfaces[3],
        'text-primary': PALETTE.text,
        'text-secondary': PALETTE.soft,
        'text-muted': PALETTE.muted,
      },
    },
  },
})

// makeColors doesn't take the message colors, so they join its answer
export const COLORS: ThemeColors = {
  ...theme,
  inputs: { dark: { ...theme.inputs.dark, 'bg-user-message': PALETTE.bubble as `#${string}`, 'text-user-message': PALETTE.bubbleInk as `#${string}` } },
}
export const COLOR_PROBLEMS: readonly string[] = problems
