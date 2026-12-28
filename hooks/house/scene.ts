import type { House } from '../../types'
import { escape } from '../draw'
import { earned } from '../growth'
import type { Palette } from '../palette'
import { short } from './beat'
import { dust } from './dust'
import { FIGURE, WAVING_MOTION, waving } from './figure'
import { CLOCK, furnish } from './furniture'
import { CREW_MOTION, crewOf } from './helpers'
import { ALWAYS, FLOORS, LOOP, type Room, placeAt, roundAt } from './motion'
import { PLANT_MOTION, plant } from './plant'
import { sign } from './sign'
import { clock, sky } from './sky'
import { shelf } from './trophies'
import { BOARD_CLIP, chalkAt, quotesAt, writingMotion } from './writing'

export const REPLIES: Record<Room, readonly string[]> = {
  board: ['My handwriting is art.', 'Quiz me later!', 'Chalk gets everywhere.', 'That one is my favorite.', 'Read it twice. It grows on you.', 'Spelling counts, right?', 'Wise words, tiny arms.'],
  study: ['Shh... compiling thoughts.', 'I read your code. Nice!', 'It works. I have no idea why.', 'Naming things is hard.', 'Just one more refactor.', 'Who wrote this? Oh. Me.', 'Tabs or spaces? Yes.'],
  servers: ['Did you try turning it off and on?', 'All green. High five!', 'Packets in, packets out.', 'There is no place like 127.0.0.1', 'It was DNS. It is always DNS.', 'Blinking means it likes you.', 'Please do not pull that cable.'],
  gym: ['Leg day. All four of them.', 'One more rep... of code.', 'Jab, jab, semicolon.', 'The bag started it.', 'Do I look stronger? Be honest.', 'Sweat now, ship later.', 'I train so the code stays light.'],
  games: ['Just one more level...', 'Player two, is that you?', 'This is research.', 'I let it win.', 'Pause? There is no pause.', 'New high score! Do not check.', 'The princess is in another repo.'],
  roof: ['I can see your code from up here.', 'Make a wish!', 'Clear skies, clean code.', 'That star is mine.', 'Do you think Mars has Wi-Fi?', 'Shh, the moon is loading.', 'Best view in the house.'],
}
export const HELLOS = [
  'Hey, that tickles!', 'Beep boop. I mean, hi!', 'You got this.', 'Did you drink water?', 'I believe in you. And in tests.', 'Commit early, nap often.', 'Boop received.', 'Careful, I was just polished.',
  'Is it snack time yet?', 'You click, therefore I am.', 'Bugs fear you.', 'Four legs, zero excuses.', 'Stretch break? I will if you will.', 'Small steps. I only have small steps.', 'Today is a good day to ship.',
  'I saved you a semicolon;', 'Ask me anything. Slowly.', 'Proud of you. Seriously.', 'Rubber ducks are my cousins.', 'You look like someone who tests.', 'One bug at a time.', 'Be right back. Just kidding.',
]
// What it calls out while something waits on the person
export const CALLS = ['A question for you!', 'Your turn!', 'Psst, I need you here!', 'What do you say?']

// Where its round is, in seconds: behind the clock by all the time it has stood and waited
export const roundOf = ({ at, behind, askedAt }: Pick<House, 'at' | 'behind' | 'askedAt'>) => ((askedAt ?? at) - behind) / 1000

// What it says to a click: now something of the room it is in, now something of its own
export function replyTo(clicks: number, second: number): string {
  const lines = clicks % 2 === 0 ? HELLOS : REPLIES[placeAt(second % LOOP).room]
  return lines[Math.floor(clicks / 2) % lines.length] ?? 'Hi!'
}

// Over its head, and kept inside the house. It walks with it, so its shift is from where it stands.
function bubble(words: string, x: number, palette: Palette, extra: string) {
  const width = Math.max(56, words.length * 6 + 20)
  const left = Math.min(268 - width, Math.max(8, x - width / 2)) - x
  return (
    `<g${extra}><rect x="${short(left)}" y="-76" width="${width}" height="24" rx="4" fill="${palette.text}"/><path d="M-6-52h12v3h-3v3h-3v3h-3v-6h-3z" fill="${palette.text}"/>` +
    `<text class="r" x="${short(left + width / 2)}" y="-60" text-anchor="middle">${escape(words)}</text></g>`
  )
}

const REPLY = 5.5
const HEART = 'h3v3h3v-3h3v3h3v6h-3v3h-3v3h-3v-3h-3v-3h-3v-6h3z'
const REPLY_MOTION =
  `.reply{animation:reply ${REPLY}s ease-out both}@keyframes reply{0%{opacity:0;transform:translateY(8px)}5%,88%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-4px)}}` +
  '.heart{animation:heart 1.8s ease-out both}@keyframes heart{0%{opacity:0;transform:translateY(8px)}25%{opacity:1}100%{opacity:0;transform:translateY(-26px)}}.greet{animation:greet .5s ease-out 3}@keyframes greet{40%{transform:translateY(-8px)}}'

// What is known of the chat's width, in letters of the app's code font: the whole of its pane, and the column its words
// are set in, which stops growing long before the pane does
export type ChatWidth = { pane?: number; words?: number }

// The app gave 189 for a pane 1490 across, and 98 for the 770 of the words in it
const LETTER = 7.87
// The house as it is where the pane's width is not known, at its largest, and at the smallest worth drawing
const [USUAL, FULL, LEAST] = [322, 460, 190]

// How many pixels the house may take in the margin beside the words. 0 for none: with a panel open the chat is narrow,
// and its words run where the house would stand.
export function roomFor({ pane, words }: ChatWidth): number {
  // Words that stop short of their widest fill their pane, and leave no margin
  if (!pane || words === undefined) return words !== undefined && words < 85 ? 0 : USUAL
  const margin = ((pane - words) / 2) * LETTER - 12
  return margin < LEAST ? 0 : Math.round(Math.min(FULL, margin))
}

// The app's sidebar stands beside the pane too, and takes up to 430 pixels. In a window wider than the pane by more than
// that a panel is open, and panels open across from the sidebar, over the place of the house. How wide a letter is
// differs between computers, so there is some to spare.
const BESIDE = 660

// The width of window from which on the house would stand under a panel. The mod knows the width of the chat alone, and
// the drawing that of its window, so the drawing is told this one and does the rest.
export const crowdedFrom = ({ pane }: ChatWidth) => (pane ? Math.ceil((pane * LETTER + BESIDE) / 50) * 50 : Infinity)

type Side = House['side']
export const HOUSE_WIDTH = 268

// How far the ground floor and the sign under it are from the middle of the scene, up and down
const [GROUND, SIGN] = [FLOORS.study - 500 + 4, 62]
// Windows by how wide they are for their height, in hundredths, a step at a time. From 160 on, the wider one is the less
// of the scene's height it shows.
const ASPECTS = [160, 170, 180, 190, 200, 210, 220, 230, 240, 260, 280, 300, 350]

// The scene grows with the window, by its width or else its height. So the house is scaled back to the room it has, and
// kept clear of the foot of the window, where the sign is pinned at a size of its own.
function fit(room: number, crowded: number, side: Side) {
  const edge = side === 'left' ? 0 : 1600
  const scale = (grown: number) => `.fit{transform:scale(${short(Math.min(1, room / (HOUSE_WIDTH * grown)), 3)})}.px{transform:scale(${short(1 / grown, 3)})}`
  const steps = Array.from({ length: 27 }, (_, index) => 1000 + index * 100)
  const wide = steps.map(width => `@media (min-width:${width}px){${scale((width + 99) / 1600)}}`).join('')
  const tall = steps.slice(0, 12).map(height => `@media (max-aspect-ratio:8/5) and (min-height:${height - 200}px){${scale((height - 101) / 1000)}}`).join('')
  const low = ASPECTS.map((aspect, index) => {
    const shown = 80_000 / (ASPECTS[index + 1] ?? aspect + 50)
    const least = Math.min(1, (shown - SIGN) / GROUND)
    return `@media (min-aspect-ratio:${aspect}/100){.foot{transform:translate(${edge}px,${short(500 + shown)}px)}${least < 1 ? `.low{transform:scale(${short(least, 3)})}` : ''}}`
  }).join('')
  const aside = Number.isFinite(crowded) ? `@media (min-width:${crowded}px){.low,.foot{display:none}}` : ''
  return `.fit,.low{transform-origin:${edge}px 500px}.foot{transform:translate(${edge}px,1000px)}${wide}${tall}${low}${aside}`
}

// The house comes and goes a floor at a time, out over the edge of the window
export const MOVING = 1.35
const FLOOR_SLIDE = 0.62
const FLOOR_AFTER = 0.09
function sliding(view: 'coming' | 'leaving', since: number, side: Side) {
  const away = `translateX(${side === 'left' ? -330 : 330}px)`
  const ease = view === 'coming' ? 'cubic-bezier(.2,.9,.3,1.08)' : 'cubic-bezier(.6,-.1,.9,.45)'
  // It comes in from the ground up, and leaves from the roof down
  const delay = (floor: number) => ` style="animation-delay:${short(0.15 + (view === 'coming' ? floor : 5 - floor) * FLOOR_AFTER - since, 2)}s"`
  return {
    motion: `.slide{animation:slide ${FLOOR_SLIDE}s ${ease} both}.fade{animation:fade .5s linear both}@keyframes slide{${view === 'coming' ? `0%{transform:${away}}100%{transform:translateX(0)}` : `0%{transform:translateX(0)}100%{transform:${away}}`}}@keyframes fade{${view === 'coming' ? '0%{opacity:0}100%{opacity:1}' : '0%{opacity:1}100%{opacity:0}'}}`,
    floor: (drawing: string, floor: number) => `<g class="slide"${delay(floor)}>${drawing}</g>`,
    fade: (drawing: string) => `<g class="fade"${delay(view === 'coming' ? 5 : 0)}>${drawing}</g>`,
  }
}

// The whole window behind the chat, with the house in the margin on one side. Every draw picks the round up where the
// clock has it, so drawing again never moves the companion.
export function scene(palette: Palette, house: House, room: number, crowded = Infinity): string {
  const [edge, page, card] = palette.surfaces
  const { side } = house
  const isLeft = side === 'left'
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="${isLeft ? 'xMinYMid' : 'xMaxYMid'} slice">`
  const lamp = `<radialGradient id="lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${card}"/><stop offset=".5" stop-color="${page}"/><stop offset="1" stop-color="${edge}"/></radialGradient>`
  const behind = `<rect width="1600" height="1000" fill="${page}"/><rect width="1600" height="1000" fill="url(#lamp)" opacity=".6"/>${dust(palette.status)}`
  // The orange squares are across the window from the house
  const ground = isLeft ? behind : `<g transform="matrix(-1 0 0 1 1600 0)">${behind}</g>`
  // Nothing in these two moves, so the app paints them once and is done
  if (room === 0) return `${open}<defs>${lamp}</defs>${ground}</svg>`
  const foot = `<g class="foot"><g class="px">${sign(house.facts, house.view === 'shown' || house.view === 'coming', side, room, palette)}</g></g>`
  if (house.view === 'hidden') return `${open}<style>${fit(room, crowded, side)}</style><defs>${lamp}</defs>${ground}${foot}</svg>`

  const { at, askedAt, view, viewAt, helpers, growth } = house
  const date = new Date(at)
  const second = roundOf(house)
  const isAsking = askedAt !== null
  const place = placeAt(second % LOOP)
  const chalk = chalkAt(second)
  const wall = clock(date, CLOCK.x, CLOCK.y)
  const { defs, floors, shaft, lift } = furnish(palette, {
    quotes: quotesAt(second),
    trophies: shelf(earned(growth)),
    plant: plant(growth.days),
    crewOf: room => crewOf(room, helpers, at),
  })

  const x = place.x + chalk.x
  // Drawn again while it speaks, it goes on from the same word
  const spoken = house.said === null ? REPLY : (at - house.said.at) / 1000
  const said = house.said !== null && !isAsking && spoken < REPLY ? house.said.words : null
  const since = (delay: number) => ` style="animation-delay:${short(delay - spoken, 2)}s"`
  const heart = (left: number, delay: number) => `<path class="heart"${since(delay)} d="M${left} -52${HEART}" fill="#f0616d" opacity="0"/>`
  const reply = said === null ? '' : bubble(said, x, palette, ` class="reply"${since(0)} opacity="0"`) + (place.y > 330 ? heart(-34, 0.1) + heart(26, 0.5) : '')
  const companion = isAsking
    ? `<g transform="translate(${short(x)} ${short(chalk.y)})">${waving(chalk.y < -1)}${bubble(CALLS[Math.floor(askedAt / 1000) % CALLS.length] ?? '', x, palette, '')}</g>`
    : `<g class="walk" transform="translate(${short(place.x)} 0)"><g class="pen">${said === null ? FIGURE : `<g class="greet"${since(0)}>${FIGURE}</g>`}${reply}</g></g>`
  // Held still, it stands where the clock has it
  const rider = `<g class="${isAsking ? 'stay' : 'rise'}" transform="translate(0 ${short(place.y)})">${lift}${companion}</g>`

  const slide = view === 'shown' ? null : sliding(view, Math.max(0, at - viewAt) / 1000, side)
  // It goes with the floor it is on, or is on its way to
  const story = Math.max(0, Object.values(FLOORS).sort((a, b) => b - a).findIndex(ground => ground <= place.y + 1))
  const parts = [
    slide ? slide.fade(sky(date) + shaft + wall.face) : sky(date) + shaft + wall.face,
    ...floors.map((floor, index) => (slide ? slide.floor(floor, index) : floor)),
    slide ? slide.floor(rider, story) : rider,
  ].join('')

  const style =
    `.w{font:13px 'Segoe Print','Bradley Hand','Chalkboard SE','Ink Free','Comic Sans MS',cursive;fill:#f0eeec}.s{font:9.5px 'Segoe Print','Bradley Hand','Chalkboard SE','Ink Free',cursive;fill:#ee8f6a}` +
    `.t{font:8px Consolas,Menlo,monospace;fill:${palette.muted}}.n{font:700 9px Consolas,Menlo,monospace;fill:#fdf1eb}.g{font:7.500px Consolas,Menlo,monospace;fill:${palette.text}}.r{font:600 11.5px 'Segoe UI',system-ui,Arial,sans-serif;fill:${edge}}` +
    writingMotion(second, isAsking) + roundAt(second, isAsking) + ALWAYS + PLANT_MOTION + wall.motion +
    (helpers.length > 0 ? CREW_MOTION : '') + (isAsking ? WAVING_MOTION : '') + (said === null ? '' : REPLY_MOTION) + (slide?.motion ?? '') + fit(room, crowded, side)
  return (
    `${open}<style>${style}</style><defs>${BOARD_CLIP}${defs}${lamp}</defs>${ground}` +
    `<g class="low"><g class="fit">${isLeft ? parts : `<g transform="translate(${1600 - HOUSE_WIDTH - 6} 0)">${parts}</g>`}</g></g>${foot}</svg>`
  )
}
