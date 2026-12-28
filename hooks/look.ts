import type { ThemeSetArgs } from 'claude-code'

import type { House } from '../types'
import { scene } from './house/scene'
import { COLORS, PALETTE } from './palette'

// The last backdrop drawn, for a surface that asks again with nothing changed
let last: { house: House | null; room: number; source: string } = { house: null, room: 0, source: '' }

export function backdropOf(house: House, room: number): string {
  if (last.house === null || last.room !== room || JSON.stringify(last.house) !== JSON.stringify(house)) last = { house, room, source: scene(PALETTE, house, room) }
  return last.source
}

const [, PAGE] = PALETTE.surfaces

export const LOOK: ThemeSetArgs = {
  colors: COLORS,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'loft', glass: { blur: 0, tint: PAGE, opacity: 0 } },
  style: {
    // Hebrew needs more air between lines than Latin does. It keeps the app's own font: the code font has thin, wide
    // Hebrew letters that are hard to read.
    Text: { fontSize: 16, lineHeight: 27 },
    Heading: { color: 'text-accent', fontSize: 19, lineHeight: 30, fontWeight: 'semibold' },
    UserMessage: {
      color: 'text-user-message',
      backgroundColor: 'bg-user-message',
      borderColor: 'border-accent',
      borderWidth: 1,
      radius: 4,
      paddingX: 16,
      paddingY: 10,
    },
    ToolUse: { fontFamily: ['code'] },
  },
}
