import { escape } from '../draw'
import { BEATS, onBeat, short } from './beat'
import { BOARD, FLOORS, LOOP, SWAPS, WRITE } from './motion'
import { QUOTES } from './quotes'

// How each quote stands on the blackboard, and the path of the chalk that writes it, a line at a time

export const SLATE = '#1c1f21'

const SIZE = 13
const LINE = 18
const SOURCE_SIZE = 9.5
const LEFT = BOARD.left + 12
const ROOM = BOARD.right - BOARD.left - 22

// How wide Segoe Print sets each letter, in hundredths of its size. A computer without that font takes another, and
// each line is stretched to the width that comes of these.
const WIDTHS = new Map(
  "23:' 25:. 29:il 30:: 32:Ij 33:; 34:, 37:f 40:  42:s 47:t 50:z 51:cr 52:?eéë 54:x 55:v 56:o 57:gq 58:b 59:Faky 60:J 61:u 63:Lh 64:-S 65:p 66:dn 67:TY 68:E 70:C 71:P 72:V 73:0123456789BRX 74:K 77:Z 78:AGU 79:D 80:O 81:HN… 88:w 95:M 101:W 103:m 114:—"
    .split(/ (?=\d+:)/)
    .flatMap(entry => [...entry.slice(entry.indexOf(':') + 1)].map(letter => [letter, Number.parseInt(entry, 10) / 100] as const)),
)

export function chalkWidth(text: string, size: number) {
  return [...text].reduce((sum, letter) => sum + (WIDTHS.get(letter) ?? 0.7), 0) * size
}

function fill(words: string, room: number, size: number): string[] {
  const lines: string[] = []
  for (const word of words.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && chalkWidth(`${last} ${word}`, size) <= room) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

// As few lines as fit the room, then as even as that many can be, so no word is left alone on the last
export function wrapWords(words: string, room = ROOM, size = SIZE): string[] {
  let lines = fill(words, room, size)
  for (let narrower = room - 4; narrower > 40; narrower -= 4) {
    const tighter = fill(words, narrower, size)
    if (tighter.length > lines.length) break
    lines = tighter
  }
  return lines
}

type Row = { text: string; y: number; size: number; letters: number; isSource: boolean }

// The lines of a quote and then its source, each with the height of its foot over the floor of the room
function rowsOf([words, source]: (typeof QUOTES)[number]): Row[] {
  const lines = wrapWords(words)
  const first = (BOARD.top + BOARD.foot) / 2 - (lines.length * LINE + 14) / 2 + 13
  return [
    ...lines.map((text, index): Row => ({ text, y: first + index * LINE, size: SIZE, letters: text.length, isSource: false })),
    { text: source, y: first + lines.length * LINE + 3, size: SOURCE_SIZE, letters: source.length, isSource: true },
  ]
}

// Two quotes to a round, each on the board until the next is written over it. A drawing holds the round before the one
// it is drawn in, and enough of those that follow to last until it is drawn again.
const ROUNDS = 3
export const CYCLE = LOOP * ROUNDS
const [EARLY = 0, LATE = 0] = SWAPS
const lasts = (index: number) => (index % 2 === 0 ? LATE - EARLY : LOOP - LATE + EARLY)
const startOf = (index: number) => Math.floor(index / 2) * LOOP + (index % 2 === 0 ? EARLY : LATE)

type Point = readonly [second: number, x: number, y: number]

const RETURN = 0.42
const DESCENT = 0.8
// Of a word's time, how much the hand rests at its end
const REST = 0.2

// Where the chalk is, from where its hand is when it stands on the floor: word by word along each line, back to the start
// of the next, and down again. The companion moves by it, and so does what hides the words to come.
function pathOf(quotes: typeof QUOTES): { path: Point[]; strokes: [from: number, to: number][] } {
  const strokes: [number, number][] = []
  const path = quotes.flatMap((quote, index) => {
    const rows = rowsOf(quote)
    const letters = rows.reduce((sum, row) => sum + row.letters, 0)
    // Short or long, it fills the time there is, so it never stands and waits for the end of it
    const pace = (WRITE.lasts - RETURN * (rows.length - 1) - DESCENT) / letters
    const points: Point[] = [[startOf(index), 0, 0]]
    let second = startOf(index) + WRITE.after
    for (const { text, y, size } of rows) {
      const [from, middle] = [LEFT - WRITE.hand.x - 2, y - 4 - WRITE.hand.y]
      const began = second
      points.push([second, from, middle])
      let written = ''
      for (const word of text.split(' ')) {
        written += written ? ` ${word}` : word
        // A word of a letter or two is one move with the next
        if (word.length < 3 && written !== text) continue
        const [start, end] = [second, began + written.length * pace]
        const x = from + chalkWidth(written, size) + 3
        second = end
        points.push([end - (end - start) * REST, x, middle], [end, x, middle])
      }
      strokes.push([began, second])
      second += RETURN
    }
    // Straight down from the last word, and from there along the board: its walk is the round's, and what it is ahead by
    // is lost on the way
    const [, ahead] = points.at(-1) ?? [0, 0, 0]
    const landed = startOf(index) + WRITE.after + WRITE.lasts
    return [...points, [landed, ahead, 0] as const, [landed + WRITE.looks, ahead, 0] as const, [landed + WRITE.looks + WRITE.walks, 0, 0] as const]
  })
  return { path, strokes }
}

type Batch = { from: number; quotes: typeof QUOTES; path: Point[]; strokes: [from: number, to: number][] }
let last: Batch | null = null

function batchAt(second: number): Batch {
  const round = Math.floor(second / LOOP) - 1
  if (last?.from !== round * LOOP) {
    const quotes = Array.from({ length: ROUNDS * 2 }, (_, index) => QUOTES[(((round * 2 + index) % QUOTES.length) + QUOTES.length) % QUOTES.length] ?? ['', ''] as const)
    last = { from: round * LOOP, quotes, ...pathOf(quotes) }
  }
  return last
}

export function chalkAt(second: number): { x: number; y: number } {
  const { from, path } = batchAt(second)
  const next = path.findIndex(([at]) => at > second - from)
  const [before, after] = [path[next - 1], path[next]]
  if (!before || !after) return { x: 0, y: 0 }
  const share = (second - from - before[0]) / (after[0] - before[0])
  return { x: before[1] + (after[1] - before[1]) * share, y: before[2] + (after[2] - before[2]) * share }
}

// Beats to a word, about
const WORD = 18

export function writingMotion(second: number, isHeld = false): string {
  const batch = batchAt(second)
  const at = (time: number) => `${short((time / CYCLE) * 100, 3)}%`
  const state = `infinite${isHeld ? ' paused' : ''}`
  const phase = short(onBeat(second - batch.from), 3)
  const shown = (name: string, seconds: number) => `.${name}{animation:${name} ${short(CYCLE)}s step-end ${state}}@keyframes ${name}{0%{opacity:1}${at(seconds)},100%{opacity:0}}`
  // Most moves are of about a word's length, and take as many beats as one. A longer one has its own count.
  const frame = ([time, x, y]: Point, next: Point | undefined, isJump = false) => {
    const beats = Math.round(((next?.[0] ?? time) - time) * BEATS)
    const pace = isJump ? ';animation-timing-function:step-end' : beats > BEATS && (next?.[1] !== x || next[2] !== y) ? `;animation-timing-function:steps(${beats})` : ''
    return `${at(time)}{transform:translate(${Math.round(x)}px,${Math.round(y)}px)${pace}}`
  }
  const path = batch.path.map((point, index, all) => frame(point, all[index + 1])).join('')
  // What hides the words goes along each line with the chalk. While the chalk is on its way to the next it stays, or
  // it would hide the end of the line again.
  const cover = batch.strokes.map(([from, to]) => batch.path.filter(([time]) => time >= from && time <= to).map((point, index, line) => frame(point, line[index + 1], index === line.length - 1)).join('')).join('')
  const strokes = (during: number) => batch.strokes.map(([from, to]) => `${at(from)}{opacity:${during}}${at(to)}{opacity:${1 - during}}`).join('')
  return (
    `${shown('early', lasts(0))}${shown('late', lasts(1))}` +
    `.pen{animation:pen ${short(CYCLE)}s steps(${WORD}) -${phase}s ${state}}@keyframes pen{0%{transform:translate(0,0)}${path}100%{transform:translate(0,0)}}` +
    `.cover{animation:cover ${short(CYCLE)}s steps(${WORD}) -${phase}s ${state}}@keyframes cover{0%{transform:translate(0,0);animation-timing-function:step-end}${cover}100%{transform:translate(0,0)}}` +
    `.busy{animation:busy ${short(CYCLE)}s step-end -${phase}s ${state}}@keyframes busy{0%{opacity:0}${strokes(1)}100%{opacity:0}}` +
    `.idle{animation:idle ${short(CYCLE)}s step-end -${phase}s ${state}}@keyframes idle{0%{opacity:1}${strokes(0)}100%{opacity:1}}`
  )
}

// The quote is on the board in full, under covers in the board's own color. One goes with the chalk and hides what it
// has yet to write: the rest of its line, whose front leans as the letters do, and all the lines below. The other
// follows the sponge. A cover only slides, which costs next to nothing; a clip that moves has the whole page painted
// again for every frame.
const [HAND_X, HAND_Y] = [WRITE.hand.x, FLOORS.board + WRITE.hand.y]
const [WIDTH, HEIGHT] = [BOARD.right - BOARD.left, BOARD.foot - BOARD.top]
const COVERS =
  `<g class="hover" opacity="0"><path class="cover" d="M${HAND_X + 4} ${HAND_Y - 10}h400v19h700v${HEIGHT + 60}h-1500v-${HEIGHT + 60}h392z" fill="${SLATE}"/></g>` +
  `<rect class="wipe" x="${BOARD.left}" y="${FLOORS.board + BOARD.top}" width="${WIDTH}" height="${HEIGHT}" transform="translate(${WIDTH} 0)" fill="${SLATE}"/>`
export const BOARD_CLIP = `<clipPath id="board"><rect x="${BOARD.left}" y="${FLOORS.board + BOARD.top}" width="${WIDTH}" height="${HEIGHT}"/></clipPath>`

export function quotesAt(second: number): string {
  const { from, quotes } = batchAt(second)
  const written = quotes.map((quote, index) => {
    const age = (second - from - startOf(index) + CYCLE) % CYCLE
    const lines = rowsOf(quote).map(({ text, y, size, isSource }) => `<text class="${isSource ? 's' : 'w'}" x="${LEFT}" y="${short(FLOORS.board + y)}" textLength="${short(chalkWidth(text, size))}" lengthAdjust="spacingAndGlyphs">${escape(text)}</text>`).join('')
    return `<g class="${index % 2 === 0 ? 'early' : 'late'}" style="animation-delay:-${short(onBeat(age), 3)}s" opacity="${age < lasts(index) ? 1 : 0}">${lines}</g>`
  }).join('')
  return `<g clip-path="url(#board)">${written}${COVERS}</g>`
}
