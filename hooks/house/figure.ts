import { short } from './beat'

// The companion, in flat squares: a body 12 wide and 8 high, two eyes, two arms and four legs. Its middle is at 0, and
// the ground under it at 0.
export const PIXEL = 4

const CLAY = '#d97757'

// With no color of its own, a square takes the one around it
const block = (x: number, y: number, width: number, height: number, color = '') =>
  `<rect x="${x * PIXEL}" y="${y * PIXEL}" width="${width * PIXEL}" height="${height * PIXEL}"${color && ` fill="${color}"`}/>`

// What it holds: the pole it wipes the board with, the chalk it writes with, a barbell, and a game's controller
const POLE =
  `<g class="pole" visibility="hidden"><rect x="-37" y="-170" width="2" height="152" fill="#a9a9ad"/><g class="sponge" visibility="hidden"><rect x="-40" y="-168" width="8" height="124" rx="1" fill="#e2c08d"/><rect x="-34" y="-168" width="2" height="124" fill="#a5803f"/><linearGradient id="smear"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><rect x="-32" y="-168" width="60" height="124" fill="url(#smear)"/></g></g>`
// Its left arm twice over: at rest, and at work with the chalk, up and down with the letters
const STICK = '<rect x="-34" y="-32" width="5" height="10" rx="1" fill="#fff"/><rect x="-34" y="-24" width="5" height="4" fill="#ee8f6a"/>'
const LEFT_ARM =
  `<g class="idle">${block(-8, -6, 3, 2)}<g class="chalk" visibility="hidden">${STICK}</g></g>` +
  `<g class="busy" visibility="hidden"><g class="scrawl">${block(-8, -6, 3, 2)}${STICK}</g>${[0, 1, 2, 3].map(crumb => `<rect class="crumb" style="animation-delay:-${short(crumb * 0.3)}s" x="${-35 + crumb * 2}" y="-22" width="1.500" height="1.500" fill="#fff"/>`).join('')}</g>`
const BARBELL = `<g class="lift" visibility="hidden"><g class="bar">${block(-11, -5.5, 22, 0.75, '#b9bcc4')}${block(-12, -7.5, 1.5, 4.75, '#4a5568')}${block(-10.25, -7, 1, 3.75, '#6b7688')}${block(10.5, -7.5, 1.5, 4.75, '#4a5568')}${block(9.25, -7, 1, 3.75, '#6b7688')}</g></g>`
const RED = '#d6453f'
const DARK_RED = '#a93430'
// In front of it, to its right: hands on the keys, or in gloves, one a little under the other
const KEYS = `<g class="keys" visibility="hidden"><g class="left-key">${block(5.5, -3.75, 3, 1.5, '#b85f43')}</g><g class="right-key">${block(5.5, -5.1, 3.5, 1.5)}</g></g>`
const GLOVES =
  `<g class="box" visibility="hidden"><g class="cross">${block(2.5, -4, 4.5, 1.5, '#b85f43')}${block(6.75, -4.75, 2.75, 2.75, DARK_RED)}</g><g class="jab">${block(2, -6, 5.5, 1.5)}${block(7, -7, 3, 3, RED)}${block(7, -7, 0.75, 3, '#f0e6d8')}</g></g>`
// What it has in mind, in a cloud over its head
const THOUGHT =
  `<g class="muse1" visibility="hidden">${block(4.5, -12.5, 0.75, 0.75, '#d4d4d4')}</g><g class="muse2" visibility="hidden">${block(5.25, -14.25, 1, 1, '#d4d4d4')}</g>` +
  '<g class="muse3" visibility="hidden"><path d="M16-79h20v3h3v11h-3v3H16v-3h-3v-11h3z" fill="#d4d4d4"/><g class="wonder" visibility="hidden"><path d="M23-76h7v3h2v3h-2v2h-3v2h-2v-4h3v-2h-3v2h-3v-3h1zM25-65h2v2h-2z" fill="#222224" transform="translate(-1 0)"/></g><g class="idea" visibility="hidden"><path d="M24-76h4v7h-1v2h-2v-2h-1zM25-65h2v2h-2z" fill="#d97757"/></g></g>'
const PAD = `<g class="pad" visibility="hidden">${block(-3, -5, 6, 2.5, '#2d3340')}${block(-3.5, -4, 1, 2, '#2d3340')}${block(2.5, -4, 1, 2, '#2d3340')}${block(-2.25, -4.25, 1.25, 0.5, '#d4d4d4')}${block(-1.9, -4.6, 0.5, 1.25, '#d4d4d4')}${block(1, -4.5, 0.6, 0.6, '#7fc98a')}${block(1.75, -4, 0.6, 0.6, '#f48b7d')}</g>`

// The can it waters the roof's plant with, tipped, and what comes out of it
const CAN =
  '<g class="water" visibility="hidden"><g transform="rotate(16 36 -24)"><path d="M33-30v-5h10v5h-2v-3h-6v3z" fill="#4a6d92"/><rect x="32" y="-30" width="13" height="12" fill="#6b93bd"/><rect x="32" y="-30" width="3" height="12" fill="#86acd3"/><path d="M45-24h3v-3h3v-3h3v3h-2v3h-3v3h-4z" fill="#6b93bd"/></g>' +
  `${[0, 1, 2].map(drop => `<rect class="drop" style="animation-delay:-${drop / 5}s" x="${53 + drop * 1.5}" y="${-21 + drop}" width="1.500" height="3" fill="#8fd0ff"/>`).join('')}</g>`

// What it stands on to reach the board: a step that flies, no wider than it is
const later = (side: number) => ` style="animation-delay:-${side / 10}s"`
const STEP =
  '<rect x="-26" y="0" width="52" height="4" rx="1" fill="#cfcfd1"/><rect x="-22" y="4" width="44" height="2" fill="#6b6b70"/>' +
  `${[-18, 12].map((x, side) => `<rect class="flame"${later(side)} x="${x}" y="6" width="6" height="4" fill="#8fd0ff"/><rect class="flame"${later(side)} x="${x + 1.5}" y="10" width="3" height="4" fill="#8fd0ff" fill-opacity=".6"/>`).join('')}`

const EYES = `<g class="blink">${block(-4, -8, 1, 2, '#000')}${block(3, -8, 1, 2, '#000')}</g>`
const LEGS = [-5, -3, 2, 4].map(x => block(x, -2, 1, 2)).join('')
const STEPPING = `<g class="odd">${block(-5, -2.5, 1, 2.5)}${block(2, -2.5, 1, 2.5)}</g><g class="even">${block(-3, -2.5, 1, 2.5)}${block(4, -2.5, 1, 2.5)}</g>`

// On its round, with all it may take up on the way. Each part is in the picture all along, and seen while it is needed.
export const FIGURE =
  `<g fill="${CLAY}"><g class="hover" visibility="hidden">${STEP}</g>` +
  // Its legs twice over, standing and stepping, one of them seen at a time
  `<g class="bob"><g class="stand">${LEGS}</g><g class="step" visibility="hidden">${STEPPING}</g>` +
  // An arm reaches under the body, so it stays joined as it lifts
  `<g class="sit" visibility="hidden"><g class="dangle">${block(-5, -2.25, 1, 2.25)}${block(2, -2.25, 1, 2.25)}</g><g class="dangle late-leg">${block(-3, -2.25, 1, 2.25)}${block(4, -2.25, 1, 2.25)}</g></g>` +
  `<g class="arms"><g class="left">${LEFT_ARM}</g><g class="right">${block(5, -6, 3, 2)}</g></g>${POLE}${block(-6, -10, 12, 8)}` +
  `<g class="look">${EYES}</g>${KEYS}${GLOVES}${BARBELL}${PAD}${CAN}${THOUGHT}` +
  `<g class="run" visibility="hidden"><rect class="sweat" x="-26" y="-42" width="3" height="4" fill="#8fd0ff"/><rect class="sweat" style="animation-delay:-.5s" x="-20" y="-46" width="3" height="4" fill="#8fd0ff"/></g></g></g>`

// Stopped where it is, turned to the person and waving, on its flying step if it was up at the board
export function waving(isUp: boolean): string {
  return `<g fill="${CLAY}">${isUp ? STEP : ''}<g class="call">${LEGS}${block(-8, -6, 3, 2)}<g class="hail">${block(5, -6, 3, 2)}</g>${block(-6, -10, 12, 8)}${EYES}</g></g>`
}

export const WAVING_MOTION =
  '.hail{animation:hail 1.2s step-end infinite}@keyframes hail{0%{transform:translate(0,-12px)}16.67%{transform:translate(4px,-14px)}33.33%{transform:translate(0,-12px)}50%{transform:translate(4px,-14px)}66.67%{transform:translate(0,-6px)}}' +
  '.call{animation:call 3.6s steps(3) infinite}@keyframes call{0%,8.33%,16.67%,25%,100%{transform:translateY(0)}4.17%,20.83%{transform:translateY(-7px)}}'

// One of its helpers: the same creature at half its size, in a color of its own, on whatever legs it is given
export function helper(color: string, legs: (standing: string, stepping: string) => string): string {
  return `<g transform="scale(.5)" fill="${color}">${legs(LEGS, STEPPING)}${block(-8, -6, 16, 2)}${block(-6, -10, 12, 8)}</g>`
}
