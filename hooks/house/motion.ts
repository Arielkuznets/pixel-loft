import { BEATS, onBeat, short } from './beat'
import { PIXEL } from './figure'

// Where the ground of each room is, in the scene's units
export const FLOORS = { roof: 268, board: 456, games: 562, servers: 668, gym: 774, study: 880 }
export type Room = keyof typeof FLOORS

export const LIFT = 235
// The blackboard, and how far ahead of its middle it holds the pole it wipes with
export const BOARD = { left: 14, right: 194, top: -170, foot: -42 }
const REACH = 36
const PACE = 52
// Writing: so long after the board is bare, for just so long, then a look up at it and a walk along it to the far side.
// The chalk is held here as it stands on the floor, over its head, so that it hides nothing it has written.
export const WRITE = { after: 1.2, lasts: 13, looks: 0.5, walks: (BOARD.right - BOARD.left) / PACE, hand: { x: BOARD.left + REACH - 36, y: -42 } }
type Stop = readonly [second: number, css: string]
type Mark = readonly [second: number, value: number]
type Span = readonly [from: number, to: number]

const move = (right: number, down: number) => `transform:translate(${right * PIXEL}px,${down * PIXEL}px)`.replace(/\b0px/g, '0')
const REST = move(0, 0)

// Its whole round, played once to write down when it is where, and doing what. A track is a list of moments and of what
// holds from each.
function perform() {
  let now = 0
  let x = BOARD.right + REACH
  let room: Room = 'board'
  const walk: Mark[] = [[0, x]]
  const rise: Mark[] = [[0, FLOORS.board]]
  const wipe: Mark[] = [[0, 1]]
  const poses: Record<'left' | 'right' | 'look' | 'bob' | 'bar' | 'jab' | 'cross', Stop[]> = { left: [], right: [], look: [], bob: [], bar: [], jab: [], cross: [] }
  // How far each line of its code has got, and each blow the bag takes, with how hard it was
  const code: Mark[][] = [[], [], [], [], []]
  const blows: Mark[] = []
  const spans: Record<string, Span[]> = {}
  const swaps: number[] = []
  const stays: { room: Room; from: number; to: number }[] = [{ room, from: 0, to: 0 }]

  const pose = (part: keyof typeof poses, right: number, down: number, second = now) => poses[part].push([second, move(right, down)])
  const span = (name: string, from: number, to: number) => (spans[name] ??= []).push([from, to])
  const wait = (seconds: number) => {
    now += seconds
  }
  const hop = (high: number) => {
    pose('bob', 0, -high)
    pose('bob', 0, 0, now + 0.2)
    wait(0.4)
  }
  const walkTo = (target: number, speed = PACE) => {
    const seconds = Math.abs(target - x) / speed
    if (seconds === 0) return
    pose('look', target > x ? 1 : -1, 0)
    span('step', now, now + seconds)
    walk.push([now, x], [now + seconds, target])
    x = target
    wait(seconds)
  }
  const go = (next: Room, target: number) => {
    walkTo(LIFT)
    const seconds = Math.abs(FLOORS[next] - FLOORS[room]) / 105 + 0.6
    pose('look', 0, FLOORS[next] < FLOORS[room] ? -1 : 1)
    rise.push([now, FLOORS[room]], [now + seconds, FLOORS[next]])
    const last = stays.at(-1)
    if (last) last.to = now
    wait(seconds)
    room = next
    stays.push({ room, from: now, to: now })
    walkTo(target)
    pose('look', 0, 0)
  }
  const wave = (times: number) => {
    for (let time = 0; time < times; time += 1) {
      pose('right', 0, -3)
      pose('right', 0, -1.5, now + 0.3)
      wait(0.6)
    }
    pose('right', 0, 0)
  }
  const tap = (part: 'left' | 'right', seconds: number, every: number, near: readonly [number, number], far: readonly [number, number]) => {
    for (let second = now; second < now + seconds - 0.05; second += every) {
      pose(part, near[0], near[1], second)
      pose(part, far[0], far[1], second + every / 2)
    }
    pose(part, 0, 0, now + seconds)
  }

  // It wipes the board on its way in, and writes the next line on its way back
  const write = () => {
    walkTo(BOARD.right + REACH)
    pose('left', -1, -1)
    const start = BOARD.left + REACH
    const from = now
    walkTo(start, 60)
    span('sponge', from, now)
    span('pole', from, now)
    wipe.push([from, 1], [now, 0])
    swaps.push(now)
    // Up in the air with the chalk, and a line at a time from there: `writing.ts` has the way it goes
    pose('left', 0, -3)
    pose('look', -1, 0)
    span('chalk', now, now + WRITE.after + WRITE.lasts)
    span('hover', now + 0.2, now + WRITE.after + WRITE.lasts)
    wait(WRITE.after)
    wipe.push([now - 0.03, 0], [now, 1])
    wait(WRITE.lasts)
    pose('left', 0, 0)
    pose('look', 0, -1)
    wait(WRITE.looks)
    walkTo(BOARD.right + REACH)
    pose('look', 0, 0)
    hop(2)
    wave(3)
    pose('look', -1, -1)
    wait(1)
  }

  write()

  go('study', 92)
  // Up on its chair: it writes two lines, stops to think, takes one back, and writes on
  const sat = now
  pose('bob', 0, -2)
  pose('look', 1, 0.5)
  wait(0.5)
  const type = (line: number, seconds: number) => {
    code[line]?.push([now, 0], [now + seconds, 1])
    wait(seconds)
  }
  const keys = (work: () => void) => {
    const from = now
    work()
    span('keys', from, now)
  }
  keys(() => {
    type(0, 1.7)
    type(1, 1.7)
  })
  pose('look', 0.5, -1)
  span('muse1', now + 0.5, now + 4.4)
  span('muse2', now + 0.9, now + 4.4)
  span('muse3', now + 1.3, now + 4.4)
  span('wonder', now + 1.3, now + 3.2)
  span('idea', now + 3.2, now + 4.4)
  wait(1.6)
  // A hand to its head
  for (let scratch = 0; scratch < 3; scratch += 1) {
    pose('right', -0.5, -3.5)
    pose('right', -1, -3, now + 0.24)
    wait(0.48)
  }
  pose('right', 0, 0)
  pose('look', 0, 0)
  pose('bob', 0, -3)
  pose('bob', 0, -2, now + 0.18)
  wait(1.3)
  pose('look', 1, 0.5)
  keys(() => {
    code[1]?.push([now, 1], [now + 0.6, 0])
    wait(0.8)
    for (const line of [1, 2, 3, 4]) type(line, 1.35)
  })
  pose('look', 1, -1)
  wait(1.1)
  pose('look', 0, 0)
  span('sit', sat, now)
  pose('bob', 0, 0)
  hop(1.5)

  go('servers', 112)
  pose('look', -1, 0)
  tap('left', 5, 0.7, [-1, -1], [-0.25, -1])
  wait(5)
  const fixed = now
  pose('look', 0, 0)
  pose('left', 0, -3)
  pose('right', 0, -3)
  hop(3)
  hop(2)
  pose('left', 0, 0)
  pose('right', 0, 0)
  pose('look', 1, -1)
  wait(2)

  go('gym', 46)
  pose('look', 1, 0)
  const running = now
  tap('left', 4.8, 0.6, [0, -1], [0, 0.5])
  tap('right', 4.8, 0.6, [0, 0.5], [0, -1])
  wait(4.8)
  span('tread', running, now)
  span('run', running, now)
  span('step', running, now)
  walkTo(108)
  pose('look', 0, 0)
  wait(0.3)
  const lifting = now
  for (let rep = 0; rep < 3; rep += 1) {
    pose('bar', 0, 0)
    pose('bar', 0, -6.5, now + 0.55)
    pose('bar', 0, -6.5, now + 0.85)
    pose('left', 0, -3, now + 0.3)
    pose('right', 0, -3, now + 0.3)
    pose('left', 0, 0, now + 1.15)
    pose('right', 0, 0, now + 1.15)
    wait(1.4)
  }
  pose('bar', 0, 0)
  span('lift', lifting, now)

  // Gloves on, side to the bag: two short rounds of blows, a duck between them, and one last hard one
  walkTo(138)
  const boxing = now
  pose('look', 1.5, 0)
  const guard = (seconds: number) => {
    for (let second = now; second < now + seconds - 0.05; second += 0.32) {
      pose('bob', -0.5, -0.75, second)
      pose('bob', -0.75, 0, second + 0.16)
    }
    wait(seconds)
  }
  const strike = (hand: 'jab' | 'cross', force: number, pause: number) => {
    pose(hand, 1.5, 0)
    pose(hand, 3.25, hand === 'cross' ? -0.5 : 0, now + 0.05)
    pose('bob', 0.75, 0, now + 0.05)
    blows.push([now + 0.06, force])
    pose(hand, 1.5, 0, now + 0.15)
    pose(hand, 0, 0, now + 0.2)
    pose('bob', -0.25, 0, now + 0.2)
    wait(pause)
  }
  guard(1)
  strike('jab', 0.7, 0.34)
  strike('jab', 0.7, 0.34)
  strike('cross', 1.2, 0.5)
  guard(0.96)
  strike('jab', 0.7, 0.3)
  strike('cross', 1.1, 0.34)
  strike('jab', 0.8, 0.5)
  // Down and back up as the bag swings home
  poses.bob.push([now, 'transform:translate(-5px,0) scaleY(.76)'])
  wait(0.4)
  pose('bob', -0.5, 0)
  wait(0.3)
  for (let blow = 0; blow < 8; blow += 1) strike(blow % 2 ? 'cross' : 'jab', 0.6, 0.22)
  guard(0.96)
  poses.bob.push([now, 'transform:translate(-7px,0) scaleY(.88)'])
  wait(0.35)
  strike('cross', 2.2, 0.9)
  span('box', boxing, now)
  span('run', boxing + 3, now + 1.5)
  pose('bob', 0, 0)
  pose('look', 0, 0)
  pose('left', 0, -3)
  pose('right', 0, -3)
  hop(2.5)
  hop(1.5)
  pose('left', 0, 0)
  pose('right', 0, 0)
  wait(0.4)

  go('board', BOARD.right + REACH)
  write()

  go('games', 124)
  pose('look', -1, 0)
  const playing = now
  tap('left', 9.6, 0.65, [1, 0.5], [1, 0])
  tap('right', 9.6, 0.9, [-1, 0], [-1, 0.5])
  for (let jump = 0; jump < 4; jump += 1) {
    wait(1.9)
    hop(1)
  }
  wait(0.4)
  span('pad', playing, now)
  pose('look', 0, 0)
  pose('left', 0, -3)
  pose('right', 0, -3)
  hop(3)
  hop(2)
  pose('left', 0, 0)
  pose('right', 0, 0)

  // A look through the telescope, and then the plant is watered
  go('roof', 122)
  pose('look', -1, -0.5)
  pose('left', -0.5, -1)
  wait(3.6)
  pose('look', -1, -1)
  hop(1)
  wait(1.6)
  pose('left', 0, 0)
  pose('look', 1, 0)
  wait(0.5)
  span('water', now, now + 4)
  pose('right', 0, -0.5)
  wait(4)
  pose('right', 0, 0)
  pose('look', 0, 0)
  hop(2)
  wave(2)

  go('board', BOARD.right + REACH)
  const last = stays.at(-1)
  if (last) last.to = now
  // Up to a tenth of a second, so that it starts over on the beat
  return { loop: Math.ceil(now * 10 - 0.001) / 10, walk, rise, wipe, poses, spans, swaps, stays, fixed, code, blows }
}

const ROUND = perform()
export const LOOP = ROUND.loop
// The two moments in a round when the board is bare, and the next line takes the last one's place
export const SWAPS = ROUND.swaps

function valueAt(marks: readonly Mark[], second: number) {
  const next = marks.findIndex(([at]) => at > second)
  const [to, after] = [marks[next] ?? marks.at(-1), marks[next - 1] ?? marks.at(-1)]
  if (!to || !after || to[0] === after[0]) return after?.[1] ?? 0
  return after[1] + ((to[1] - after[1]) * (second - after[0])) / (to[0] - after[0])
}

// Where it is at a moment of its round, for a word it says there
export function placeAt(second: number): { x: number; y: number; room: Room } {
  const stay = [...ROUND.stays].reverse().find(({ from }) => from <= second)
  return { x: valueAt(ROUND.walk, second), y: valueAt(ROUND.rise, second), room: stay?.room ?? 'board' }
}

const at = (second: number) => `${short((onBeat(second) / LOOP) * 100, 3)}%`

// A class that plays its stops over the whole round, from `phase` seconds into it
function play(name: string, stops: readonly Stop[], phase: string, ease: string) {
  const frames = [...stops]
    .sort((a, b) => a[0] - b[0])
    .map(([second, css]) => ({ at: at(second), css }))
    // Of two at one moment the later holds, and a track of jumps need not say the same twice
    .filter((frame, index, all) => frame.at !== all[index + 1]?.at)
    .filter((frame, index, all) => ease !== 'step-end' || index === all.length - 1 || frame.css !== all[index - 1]?.css)
  return `.${name}{animation:${name} ${LOOP}s ${ease} ${phase}}@keyframes ${name}{${frames.map(({ at, css }) => `${at}{${css}}`).join('')}}`
}

// A way from mark to mark, a beat at a time
const travel = (marks: readonly Mark[], css: (value: number) => string): Stop[] =>
  [...marks, [LOOP, marks.at(-1)?.[1] ?? 0] as const].map(([second, value], index, all) => {
    const [next = second, target = value] = all[index + 1] ?? []
    const beats = target === value ? 1 : Math.max(1, Math.round((next - second) * BEATS))
    return [second, `${css(value)};animation-timing-function:steps(${beats})`]
  })

const held = (marks: readonly Mark[], css: (value: number) => string): Stop[] => {
  const last = marks.at(-1)
  return [...marks, [LOOP, last?.[1] ?? 0] as const].map(([second, value]) => [second, css(value)])
}

const closed = (stops: readonly Stop[], rest = REST): Stop[] => [[0, rest], ...stops.filter(([second]) => second > 0.001 && second < LOOP - 0.001), [LOOP, rest]]

const earliest = (a: Span, b: Span) => a[0] - b[0]
// Spans that touch, as one, and the time between them
const joined = (spans: readonly Span[]) =>
  [...spans].sort(earliest).reduce<Span[]>((all, [from, to]) => {
    const before = all.at(-1)
    return before && from - before[1] < 0.05 ? [...all.slice(0, -1), [before[0], Math.max(before[1], to)]] : [...all, [from, to]]
  }, [])
const between = (spans: readonly Span[]): Span[] => {
  const all = joined(spans)
  return [0, ...all.map(([, to]) => to)].map((from, index): Span => [from, all[index]?.[0] ?? LOOP]).filter(([from, to]) => to - from > 0.02)
}

// Seen during its spans and at no other time, for a track that jumps from stop to stop
function seen(spans: readonly Span[]): Stop[] {
  const all = joined(spans)
  const stops = all.flatMap(([from, to]): Stop[] => [[from, 'opacity:1'], [to, 'opacity:0']]).filter(([second]) => second > 0.001 && second < LOOP - 0.001)
  const isSeen = (second: number) => all.some(([from, to]) => from <= second && second < to)
  return [[0, `opacity:${isSeen(0.001) ? 1 : 0}`], ...stops, [LOOP, `opacity:${isSeen(LOOP - 0.001) ? 1 : 0}`]]
}

// The dark over a room, gone while it is there
const DIM = 0.34
const DUSK = 0.9
function dimmed(stays: readonly Span[]): Stop[] {
  const stops: Stop[] = []
  const mark = (second: number, value: number) => stops.push([Math.min(LOOP, Math.max(0, second)), `opacity:${value}`])
  if ((stays[0]?.[0] ?? 0) > 0.001) mark(0, DIM)
  for (const [from, to] of stays) {
    if (from > 0.001) mark(from - DUSK, DIM)
    mark(from, 0)
    mark(to, 0)
    if (to < LOOP - 0.001) mark(to + DUSK, DIM)
  }
  if ((stays.at(-1)?.[1] ?? 0) < LOOP - 0.001) mark(LOOP, DIM)
  return stops
}

// The bag goes with a blow, comes back past the middle, and settles, unless the next one is there first
function swings(blows: readonly Mark[]): Stop[] {
  const settle: Mark[] = [[0, 0], [0.07, -6], [0.2, 2.5], [0.42, -2], [0.72, 1.2], [1.1, -0.5], [1.5, 0]]
  return blows.flatMap(([second, force], index) => {
    const next = blows[index + 1]?.[0] ?? LOOP
    return settle.slice(index === 0 || second - (blows[index - 1]?.[0] ?? 0) > 1.5 ? 0 : 1).filter(([after]) => second + after < next).map(([after, turn]): Stop => [second + after, `transform:rotate(${short(turn * force)}deg)`])
  })
}

const SHOWN = ['step', 'sit', 'keys', 'box', 'muse1', 'muse2', 'muse3', 'wonder', 'idea', 'pole', 'sponge', 'chalk', 'hover', 'run', 'tread', 'lift', 'pad', 'water']

// The motion of a round picked up at a second of the clock, or standing still there
export function roundAt(second: number, isHeld = false): string {
  const { poses, spans, stays, fixed, code, blows } = ROUND
  const phase = `-${short(onBeat(second % LOOP), 3)}s infinite${isHeld ? ' paused' : ''}`
  const track = (name: string, stops: readonly Stop[], ease: string) => play(name, stops, phase, ease)
  const [lifted, dropped] = spans.lift?.[0] ?? [0, 0]
  return [
    track('walk', travel(ROUND.walk, value => `transform:translateX(${short(value)}px)`), 'linear'),
    track('rise', travel(ROUND.rise, value => `transform:translateY(${short(value)}px)`), 'linear'),
    track('wipe', travel(ROUND.wipe, value => `transform:translateX(${short(value * (BOARD.right - BOARD.left))}px)`), 'linear'),
    ...(['left', 'right', 'look', 'bob', 'jab', 'cross'] as const).map(part => track(part, closed(poses[part]), 'step-end')),
    track('bar', closed(poses.bar), 'steps(12)'),
    track('bag', closed(swings(blows), 'transform:rotate(0)'), 'steps(4)'),
    track('spark', closed(blows.flatMap(([second]): Stop[] => [[second, 'opacity:1'], [second + 0.1, 'opacity:0']]), 'opacity:0'), 'step-end'),
    ...SHOWN.map(name => track(name, seen(spans[name] ?? []), 'step-end')),
    // Legs that stand, wherever it neither walks nor sits, and arms at its sides, wherever they have nothing to do in front
    track('stand', seen(between([...(spans.step ?? []), ...(spans.sit ?? [])])), 'step-end'),
    track('arms', seen(between([...(spans.keys ?? []), ...(spans.box ?? [])])), 'step-end'),
    // The bar lies on the floor while nobody lifts it
    track('down', seen([[0, lifted], [dropped, LOOP]]), 'step-end'),
    track('fault', seen([[0, fixed], [Math.min(LOOP, fixed + 60), LOOP]]), 'step-end'),
    track('well', seen([[fixed, Math.min(LOOP, fixed + 4)]]), 'step-end'),
    // A line of code comes a few letters at a time
    ...code.map((marks, line) => track(`code${line}`, held([[0, 0], ...marks, [LOOP - 1, 1], [LOOP - 0.6, 0]], value => `transform:scaleX(${value})`), 'steps(12)')),
    ...(['study', 'servers', 'gym', 'board', 'games'] as const).map(room => track(`dim-${room}`, dimmed(stays.filter(stay => stay.room === room).map(({ from, to }) => [from, to] as const)), 'steps(9)')),
  ].join('')
}

// What never stops: blinks, steam, lights, the game on the screen. Each goes in steps that fall on the beat, as many as
// it takes to look alive and no more.
export const ALWAYS =
  '.odd{animation:tread-in .4s step-end infinite}.even{animation:tread-in .4s step-end -.2s infinite}@keyframes tread-in{0%{transform:translateY(-4px)}50%{transform:translateY(0)}}' +
  '.blink{transform-box:fill-box;transform-origin:center;animation:blink 5s step-end infinite}@keyframes blink{0%,100%{transform:scaleY(1)}96%{transform:scaleY(.15)}}' +
  '.steam{animation:steam 4s steps(8) infinite}@keyframes steam{0%{opacity:0;transform:translateY(3px)}40%{opacity:.45}100%{opacity:0;transform:translateY(-7px)}}' +
  '.led{animation:led 2s step-end infinite}@keyframes led{0%{opacity:1}40%{opacity:.25}55%{opacity:1}80%{opacity:.35}}' +
  '.star{animation:star 6s steps(5) infinite}@keyframes star{50%{opacity:.15}}' +
  '.comet{animation:comet 20s steps(10) infinite}@keyframes comet{0%,90%{opacity:0;transform:translate(0,0)}92%{opacity:1}97%,100%{opacity:0;transform:translate(-70px,42px)}}' +
  '.cloud{animation:cloud 60s steps(60) infinite alternate}@keyframes cloud{to{transform:translateX(34px)}}' +
  '.packet{animation:packet 4s steps(20) infinite}@keyframes packet{to{transform:translate(var(--x),var(--y))}}' +
  '.scrawl{animation:scrawl .6s step-end infinite}@keyframes scrawl{0%{transform:translate(0,1px)}16.667%{transform:translate(1px,-5px)}33.333%{transform:translate(0,3px)}50%{transform:translate(2px,-2px)}66.667%{transform:translate(0,2px)}83.333%{transform:translate(1px,-4px)}}' +
  '.flame{animation:flame .2s step-end infinite}@keyframes flame{0%{opacity:.95}50%{opacity:.45}}' +
  '.crumb{animation:crumb 1s steps(10) infinite}@keyframes crumb{0%{opacity:.9;transform:translate(0,0)}100%{opacity:0;transform:translate(4px,26px)}}' +
  '.belt{animation:belt .4s steps(4) infinite}@keyframes belt{to{transform:translateX(-10px)}}' +
  '.left-key{animation:key .3s step-end infinite}.right-key{animation:key .4s step-end -.1s infinite}@keyframes key{0%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}' +
  '.dangle{animation:dangle 2s steps(5) infinite}.dangle.late-leg{animation-delay:-1s}@keyframes dangle{0%,100%{transform:translateX(-1.5px)}50%{transform:translateX(1.5px)}}' +
  '.pan{animation:pan 14s steps(35) infinite}@keyframes pan{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(7deg)}}' +
  '.block{animation:block 2s steps(20) infinite}@keyframes block{to{transform:translateX(-72px)}}' +
  '.jump{animation:jump 2s steps(3) infinite}@keyframes jump{0%,55%,85%,100%{transform:translateY(0)}70%{transform:translateY(-13px)}}' +
  '.march{animation:march 1.6s step-end infinite}@keyframes march{0%{transform:translateX(0)}50%{transform:translateX(3px)}}' +
  '.sweat{animation:sweat 1s steps(5) infinite}@keyframes sweat{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-9px,12px)}}' +
  '.drop{animation:drop .6s steps(6) infinite}@keyframes drop{0%{opacity:1;transform:translateY(0)}100%{opacity:.4;transform:translateY(15px)}}'
