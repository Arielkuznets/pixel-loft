import type { Facts } from '../../types'
import { houseIcon, write } from '../draw'
import type { Palette } from '../palette'
import { limitTexts } from '../words'
import { short } from './beat'

// A sign at the foot of the margin, under the house: what the app itself doesn't keep in sight, and a switch that a
// click works. It is in the backdrop, which the app always shows. What a mod draws by the message box it shows as it
// sees fit.

export type Piece = { text: string; ink: string; percent?: number }

// A unit of the sign is a pixel of the window, whatever the size of the window
const SIZE = 12
const LETTER = SIZE * 0.58
const ROW = 18
const PAD = 10
const OFF_THE_EDGE = 8
// In letters: what is between two pieces, and what the switch takes
const GAP = 2
const SWITCH = 8
const WIDEST = 330

export const lettersIn = (room: number) => Math.floor((Math.min(room, WIDEST) - OFF_THE_EDGE - 2 * PAD) / LETTER)
const lengthOf = (row: readonly Piece[]) => row.reduce((sum, { text }) => sum + text.length, 0) + Math.max(0, row.length - 1) * GAP

// What it says: the plan's limits, and under them the last test run and what waits in Git. Where there is no room for
// all of it, the last of these go first.
export function rowsOf({ limits, run, ahead, changed }: Facts, letters: number, palette: Palette): Piece[][] {
  const level = (percent: number) => (percent >= 95 ? palette.red : percent >= 80 ? palette.yellow : palette.soft)
  const { hours, week } = limitTexts(limits)
  const limitRow = (isWhole: boolean): Piece[] => [
    ...(hours ? [{ text: isWhole ? hours.text : hours.brief, ink: level(hours.percent), percent: hours.percent }] : []),
    ...(week ? [{ text: week.text, ink: level(week.percent), percent: week.percent }] : []),
  ]
  const first = lengthOf(limitRow(true)) <= letters ? limitRow(true) : limitRow(false)

  const second: Piece[] = []
  const add = (text: string, ink: string) => {
    if (lengthOf([...second, { text, ink }]) + GAP + SWITCH <= letters) second.push({ text, ink })
  }
  if (run) add(`${run.hasPassed ? '✓' : '✗'} ${run.label}`, run.hasPassed ? palette.green : palette.red)
  if (ahead > 0) add(`↑${ahead} to push`, palette.yellow)
  if (changed > 0) add(`${changed} uncommitted`, palette.soft)

  // The switch stands at the end of the last row, or in one of its own
  const isOneRow = second.length === 0 && lengthOf(first) + GAP + SWITCH <= letters
  return first.length === 0 ? [second] : isOneRow ? [first] : [first, second]
}

// What a click on the backdrop is on, by how far across the window it is and how far down. The sign is some 300 pixels by
// 54 in the corner, and the house is over it.
export function clickedOn({ x, y }: { x: number; y: number }, side: 'left' | 'right'): 'sign' | 'house' | null {
  const across = side === 'left' ? x : 1 - x
  if (y >= 60 / 64) return across < 0.17 ? 'sign' : null
  return across < 0.19 ? 'house' : null
}

// Its corner is at 0, 0: the lower one of the window, on the side of the house
export function sign(facts: Facts, isHouseShown: boolean, side: 'left' | 'right', room: number, palette: Palette): string {
  const rows = rowsOf(facts, lettersIn(room), palette)
  const long = rows.map((row, index) => lengthOf(row) + (index < rows.length - 1 ? 0 : SWITCH + (row.length > 0 ? GAP : 0)))
  const width = Math.max(...long) * LETTER + 2 * PAD
  const height = rows.length * ROW + 10
  const left = side === 'left' ? OFF_THE_EDGE : -OFF_THE_EDGE - width
  const top = -OFF_THE_EDGE - height

  const words = rows.map((row, index) => {
    const y = top + 17 + index * ROW
    let x = left + PAD
    return row.map(({ text, ink, percent }) => {
      const [from, wide] = [x, text.length * LETTER]
      x += wide + GAP * LETTER
      // How full a limit is, under its words
      const bar = percent === undefined ? '' : `<path d="M${short(from)} ${short(y + 4)}h${short(wide)}v2h-${short(wide)}z" fill="${palette.surfaces[3]}"/><path d="M${short(from)} ${short(y + 4)}h${short((wide * Math.min(100, percent)) / 100)}v2h-${short((wide * Math.min(100, percent)) / 100)}z" fill="${ink === palette.soft ? palette.status : ink}"/>`
      return write(text, from, Number(short(y)), SIZE, ink) + bar
    }).join('')
  }).join('')
  const [x, y] = [left + width - PAD - SWITCH * LETTER, top + 17 + (rows.length - 1) * ROW]
  const button =
    `<rect x="${short(x)}" y="${short(y - 13)}" width="${short(SWITCH * LETTER + 4)}" height="18" rx="3" fill="${palette.surfaces[2]}" stroke="${palette.line}"/>` +
    `<g transform="translate(${short(x + 6)} ${short(y - 11.5)})">${houseIcon(isHouseShown, palette.soft, palette.yellow)}</g>` +
    write(isHouseShown ? 'hide' : 'show', x + 25, Number(short(y)), SIZE, isHouseShown ? palette.soft : palette.accent)
  return `<rect x="${short(left)}" y="${short(top)}" width="${short(width)}" height="${height}" rx="4" fill="${palette.surfaces[0]}" stroke="${palette.line}"/>${words}${button}`
}
