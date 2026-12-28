import { SEEN, UNSEEN } from './house/beat'

export const FONT = 'Cascadia Code, Cascadia Mono, JetBrains Mono, Consolas, monospace'
// Every text is stretched to this advance, so a drawing measures the same in any of the fonts
const ADVANCE = 0.58
// The code fonts have no Hebrew, so a name in Hebrew takes the system's own, which is narrower
const HEBREW_FONT = 'Segoe UI, Arial, sans-serif'
const HEBREW_ADVANCE = 0.49

function isHebrew(text: string) {
  return /[\u0590-\u05ff]/.test(text)
}

export type Picture = { source: string; width: number; height: number }

export function escape(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function clip(text: string, length: number) {
  const letters = [...text]
  return letters.length > length ? `${letters.slice(0, length - 1).join('')}…` : text
}

export function widthOf(text: string, size: number) {
  return [...text].length * size * (isHebrew(text) ? HEBREW_ADVANCE : ADVANCE)
}

export function write(text: string, x: number, y: number, size: number, color: string, extra = '') {
  return `<text x="${x.toFixed(1)}" y="${y}" font-family="${isHebrew(text) ? HEBREW_FONT : FONT}" font-size="${size}" fill="${color}" textLength="${widthOf(text, size).toFixed(1)}" lengthAdjust="spacingAndGlyphs"${extra}>${escape(text)}</text>`
}

// 14 by 14, drawn with a line in the color around it
const ICON_PATHS = {
  check: '<path d="M2.500 7.500 5.700 10.500 11.500 3.700"/>',
  cross: '<path d="M3.500 3.500l7 7M10.500 3.500l-7 7"/>',
  shell: '<path d="M1.500 2.500h11v9h-11zM4 5.500 5.800 7 4 8.500M7.500 9H10"/>',
  file: '<path d="M3 1.500h5L11 4.500v8H3zM8 1.500v3h3"/>',
  pencil: '<path d="M2.500 11.500l.700-2.700L9.500 2.500l2 2-6.300 6.300zM8.300 3.700l2 2"/>',
  search: '<circle cx="6" cy="6" r="3.800"/><path d="M8.800 8.800 12 12"/>',
  globe: '<circle cx="7" cy="7" r="5.300"/><path d="M1.700 7h10.600M7 1.700c3 3 3 7.600 0 10.600M7 1.700c-3 3-3 7.600 0 10.600"/>',
  robot: '<path d="M2.500 5h9v6.500h-9zM7 5V2.500M5 8v.500M9 8v.500"/>',
  plug: '<path d="M5 1.500V5M9 1.500V5M3.500 5h7v2.500a3.500 3.500 0 0 1-7 0zM7 11v2"/>',
} as const

export type IconName = keyof typeof ICON_PATHS

export function icon(name: IconName, color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`
}

// An arc that turns, for what is still running
export function spinner(color: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round">` +
    '<style>.a{transform-origin:7px 7px;animation:a 1.2s steps(12) infinite}@keyframes a{to{transform:rotate(360deg)}}</style>' +
    '<circle cx="7" cy="7" r="5" stroke-opacity="0.25"/><path class="a" d="M7 2a5 5 0 0 1 5 5"/></svg>'
  )
}

// The house itself, its lamps on or off, for the button that hides it
export function houseIcon(isLit: boolean, line: string, lamp: string): string {
  const window = (x: number, y: number) => `<path d="M${x} ${y}h3v3h-3z" fill="${isLit ? lamp : 'none'}" stroke="${isLit ? lamp : line}" stroke-width=".8"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="14" height="14"><path d="M1 6.500 7 1.500l6 5M2.500 5.500v7h9v-7" fill="none" stroke="${line}" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round"/>${window(4, 7)}${window(8, 7)}</svg>`
}

// The companion at work, small enough to sit beside a word: it types, thinks, has an idea, drinks its coffee and walks
// up and down, and starts over. Each act is eight beats long, and nothing changes between beats.
const BEAT = 0.4
const BEATS = 8
const ACTS = 5
export function thinker(): Picture {
  const tracks: string[] = []
  // A class that holds one value after another. An act's values share its beats evenly.
  const track = (acts: readonly (readonly string[])[], css: (value: string) => string) => {
    const name = `t${tracks.length}`
    const all = acts.flatMap(act => Array.from({ length: BEATS }, (_, beat) => act[Math.floor((beat * act.length) / BEATS)] ?? ''))
    const frames = all.map((value, beat) => ({ value, at: Number(((beat / all.length) * 100).toFixed(2)) })).filter(({ value }, beat) => value !== all[beat - 1])
    tracks.push(`.${name}{animation:${name} ${BEAT * all.length}s step-end infinite}@keyframes ${name}{${frames.map(({ value, at }) => `${at}%{${css(value)}}`).join('')}}`)
    return name
  }
  const pixel = 1.5
  const px = (value: number) => Number((value * pixel).toFixed(2))
  const block = (x: number, y: number, width: number, height: number, color = '', name = '') =>
    `<rect x="${px(x)}" y="${px(y)}" width="${px(width)}" height="${px(height)}"${color && ` fill="${color}"`}${name && ` class="${name}"`}/>`
  const moved = (acts: readonly (readonly string[])[]) => track(acts, value => `transform:translate(${value.split(' ').map(part => `${px(Number(part))}px`).join(',')})`)
  // Either there or not, or else as strong as it says
  const shown = (acts: readonly (readonly string[])[]) => track(acts, acts.flat().every(value => value === '0' || value === '1') ? value => (value === '1' ? SEEN : UNSEEN) : value => `opacity:${value}`)
  const only = (act: number, values: readonly string[]) => shown(Array.from({ length: ACTS }, (_, index) => (index === act ? values : ['0'])))
  const group = (name: string, inside: string, extra = '') => `<g class="${name}"${extra}>${inside}</g>`
  const hidden = ' visibility="hidden"'
  const [still, up] = ['0 0', '0 -1']
  const steps = (first: string, second: string) => [first, second, first, second, first, second, first, second]
  const rays = only(2, steps('1', '.2'))

  const legs = (xs: readonly number[], walk: readonly string[]) => group(moved([[still], [still], [still], [still], walk]), xs.map(x => block(x, 15, 1, 2)).join(''))
  const right = group(moved([steps(still, up), [still], ['0 -3', '0 -2', '0 -3', still], [still], [still]]), block(13, 11, 4, 2))
  const left = group(moved([steps(up, still), [still], ['0 -3', '0 -2', '0 -3', still], [still, '0 -2', '0 -2', still], [still]]), block(0, 11, 4, 2))
  const mug = group(only(3, ['1']), group(moved([[still], [still], [still], [still, '1.3 -2', '1.3 -2', still], [still]]), block(-1, 8, 2.5, 3, '#efe8d6') + block(-1.8, 8.8, 0.8, 1.5, '#efe8d6') + block(-0.2, 5.5, 0.7, 1.5, '#fff', only(3, steps('0', '.7')))), hidden)
  const eyes = group(moved([['1 .5'], ['1 -1'], ['0 -1', still, still, '1 0'], [still, '-1 0', '-1 0', still], ['-1 0', '-1 0', '1 0', '1 0']]), block(4, 9, 1, 2, '#000') + block(11, 9, 1, 2, '#000'))
  const body = group(
    moved([[still], [still], [up, still, up, still, still, still, still, still], [still], ['-1 0', '-2 0', '-3 0', '-4 0', '-3 0', '-2 0', '-1 0', still]]),
    legs([3, 10], steps(up, still)) + legs([5, 12], steps(still, up)) + left + right + block(2, 7, 12, 8) + eyes + mug,
    ' fill="#d97757"',
  )
  // Lines of code that rise from the laptop, a cloud of thought, and a lamp for the idea
  const code = [['#c586c0', '0 1 1 1 0 1 1 1'], ['#9cdcfe', '0 0 1 1 0 0 1 1'], ['#ce9178', '0 0 0 1 0 0 0 1']].map(([color, values = ''], line) => block(18 + line * 1.5, 11 - line * 3, 4 - line * 0.7, 0.9, color, only(0, values.split(' ')))).join('')
  const thoughts = [[15, 5, 1.3, '0 1 1 1'], [17.5, 3, 1.8, '0 0 1 1'], [21, 0.7, 2.6, '0 0 0 1']].map(([x, y, size, values]) => block(Number(x), Number(y), Number(size), Number(size), '#d4d4d4', only(1, String(values).split(' ')))).join('')
  const lamp = group(only(2, ['1']), block(6, 0, 4, 3.4, '#ffd76a') + block(6.8, 3.4, 2.4, 1, '#9aa0aa') + block(4, 1.2, 1, 0.8, '#ffd76a', rays) + block(11, 1.2, 1, 0.8, '#ffd76a', rays), hidden)
  const laptop = block(20, 15, 9, 1, '#9aa0aa') + block(28, 8, 1, 8, '#9aa0aa') + block(27, 9, 1, 6, '#8fd0ff')
  return {
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 0 52 26" width="52" height="26"><style>${tracks.join('')}</style>${laptop}${code}${body}${thoughts}${lamp}</svg>`,
    width: 52,
    height: 26,
  }
}
