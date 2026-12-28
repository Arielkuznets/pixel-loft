import { describe, expect, test } from 'claude-code/testing'

import type { Facts, House } from '../types'
import { trophyCard } from '../hooks/card'
import { houseIcon, thinker } from '../hooks/draw'
import { NO_GROWTH, earned } from '../hooks/growth'
import { crewOf, freePost } from '../hooks/house/helpers'
import { BOARD, FLOORS, LOOP, SWAPS, WRITE, placeAt } from '../hooks/house/motion'
import { plant, stageOf } from '../hooks/house/plant'
import { QUOTES } from '../hooks/house/quotes'
import { CALLS, HELLOS, HOUSE_WIDTH, REPLIES, crowdedFrom, replyTo, roomFor, roundOf, scene } from '../hooks/house/scene'
import { clickedOn, lettersIn, rowsOf, sign } from '../hooks/house/sign'
import { skyAt, sunHours } from '../hooks/house/sky'
import { TROPHIES } from '../hooks/house/trophies'
import { CYCLE, chalkAt, chalkWidth, wrapWords } from '../hooks/house/writing'
import { PALETTE } from '../hooks/palette'

const FACTS: Facts = { limits: [{ kind: 'five_hour', percent: 28, resetsAt: '2026-12-28T21:30:00Z' }, { kind: 'seven_day', percent: 85, resetsAt: null }], run: { label: 'ctest: 12 passed', hasPassed: true }, ahead: 2, changed: 3 }
const HOUSE: House = { at: 0, behind: 0, askedAt: null, view: 'shown', viewAt: 0, side: 'left', said: null, helpers: [], growth: NO_GROWTH, facts: FACTS }
const ROOM = 322
const draw = (second: number, state: Partial<House> = {}, room = ROOM) => scene(PALETTE, { ...HOUSE, at: second * 1000, ...state }, room)
const said = (second: number, words: string) => draw(second, { said: { words, at: second * 1000 } })
// A moment well past the clock's own start, on a round's first second
const START = Math.ceil(1_800_000_000 / LOOP) * LOOP

test('every quote is in English, names its source, and is there once', () => {
  expect(new Set(QUOTES.map(([words]) => words)).size).toBe(QUOTES.length)
  expect(QUOTES.length).toBeGreaterThan(199)
  for (const [words, source] of QUOTES) {
    expect(words).toMatch(/^[A-Za-z ,.;:?'—…-]+$/)
    expect(source).toMatch(/^[A-Z][A-Za-zéë ,.:'\d-]+$/)
  }
})

test('each quote fits the board, with nothing lost', () => {
  for (const [words, source] of QUOTES) {
    const lines = wrapWords(words)
    expect(lines.join(' ')).toBe(words)
    expect(lines.length).toBeLessThan(7)
    for (const line of lines) expect(chalkWidth(line, 13)).toBeLessThanOrEqual(158)
    expect(chalkWidth(source, 9.5)).toBeLessThanOrEqual(158)
  }
})

describe('the round', () => {
  test('visits every room, and ends where it began', () => {
    const rooms = new Set(Array.from({ length: Math.floor(LOOP) }, (_, second) => placeAt(second).room))
    expect([...rooms].sort()).toEqual(Object.keys(FLOORS).sort())
    expect(Math.abs(placeAt(LOOP - 0.01).x - placeAt(0).x)).toBeLessThan(1)
    expect(Math.abs(placeAt(LOOP - 0.01).y - placeAt(0).y)).toBeLessThan(1)
  })

  test('keeps it inside its house', () => {
    for (let second = 0; second < LOOP; second += 0.5) {
      const { x, y } = placeAt(second)
      expect(x).toBeGreaterThan(39)
      expect(x).toBeLessThan(237)
      expect(y).toBeGreaterThan(267)
      expect(y).toBeLessThan(881)
    }
  })

  test('is at the board whenever a quote changes', () => {
    expect(SWAPS).toHaveLength(2)
    for (const swap of SWAPS) expect(placeAt(swap).room).toBe('board')
  })

  test('shows one quote at a time, a new one after each swap', () => {
    const shown = (second: number) => {
      const seen = [...draw(START + second).matchAll(/class="(?:early|late)" style="[^"]*">.*?<text class="s"[^>]*>(.*?)<\/text>/g)].map(match => match[1])
      expect(seen).toHaveLength(1)
      return seen[0]
    }
    const [early = 0, late = 0] = SWAPS
    expect(shown(early + 1)).toBe(shown(late - 1))
    expect(shown(late + 1)).not.toBe(shown(late - 1))
    expect(shown(late + 1)).toBe(shown(LOOP + early - 1))
    expect(shown(LOOP + early + 1)).not.toBe(shown(LOOP + early - 1))
  })

  test('has every part seen at its times and at no other', () => {
    const drawing = draw(START)
    for (const name of ['pad', 'lift', 'pole', 'chalk', 'hover', 'run', 'stand', 'step', 'fault', 'sit', 'keys', 'box', 'arms', 'muse3', 'water']) {
      // It jumps from seen to unseen, with nothing between
      expect(drawing).toMatch(new RegExp(`\\.${name}\\{animation:${name} [\\d.]+s step-end`))
      const frames = [...(new RegExp(`@keyframes ${name}\\{((?:[\\d.]+%\\{visibility:\\w+\\})+)\\}`).exec(drawing)?.[1] ?? '').matchAll(/([\d.]+)%\{visibility:(\w+)\}/g)].map(match => [Number(match[1]), match[2]] as const)
      expect(frames[0]?.[0]).toBe(0)
      expect(frames.at(-1)?.[0]).toBe(100)
      frames.slice(1, -1).forEach(([at, value], index) => {
        expect(at).toBeGreaterThan(frames[index]?.[0] ?? 0)
        expect(value).not.toBe(frames[index]?.[1])
      })
    }
  })
})

describe('the writing', () => {
  const seconds = Array.from({ length: Math.floor(CYCLE * 2) }, (_, half) => START + half / 2)

  test('stays on the board, and only while it is there to write', () => {
    for (const second of seconds) {
      const { x, y } = chalkAt(second)
      if (x === 0 && y === 0) continue
      expect(placeAt(second % LOOP).room).toBe('board')
      expect(x + WRITE.hand.x).toBeLessThan(BOARD.right)
      expect(y + WRITE.hand.y).toBeGreaterThan(BOARD.top)
    }
  })

  test('ends just as the time for it does, and it walks on at once', () => {
    for (let round = 1; round < QUOTES.length / 2; round += 1) {
      for (const swap of SWAPS) {
        const start = round * LOOP + swap + WRITE.after
        expect(chalkAt(start + 1).y).toBeLessThan(-20)
        expect(chalkAt(start + WRITE.lasts - 1).y).toBeLessThan(0)
        expect(chalkAt(start + WRITE.lasts + 0.01).y).toBe(0)
        // Where it is on the floor, from the landing on: always on its way, and never backward
        const ground = (second: number) => placeAt(second % LOOP).x + chalkAt(second).x
        const walk = start + WRITE.lasts + WRITE.looks
        for (let second = walk; second < walk + WRITE.walks - 0.3; second += 0.25) expect(ground(second + 0.25)).toBeGreaterThan(ground(second))
        expect(Math.abs(ground(walk + WRITE.walks) - 230)).toBeLessThan(1)
      }
    }
  })
})

test('its hand writes while the chalk goes along a line, and rests on the way back', () => {
  const scene = draw(START + 3)
  const frames = (name: string) => [...(new RegExp(`@keyframes ${name}\\{((?:[\\d.]+%\\{visibility:\\w+\\})+)\\}`).exec(scene)?.[1] ?? '').matchAll(/([\d.]+)%\{visibility:(\w+)\}/g)].map(match => [Number(match[1]), match[2] === 'inherit'] as const)
  const [busy, idle] = [frames('busy'), frames('idle')]
  expect(busy.length).toBeGreaterThan(40)
  // One arm is always seen, and never both
  expect(idle.map(([at, isSeen]) => [at, !isSeen])).toEqual(busy.map(([at, isSeen]) => [at, isSeen]))
  busy.slice(1).forEach(([at], index) => expect(at >= (busy[index]?.[0] ?? 0)).toBe(true))
})

test('it never stands in front of what it has written', () => {
  // Its head is under the line the chalk is on
  expect(WRITE.hand.y).toBeLessThan(-40)
})

describe('the room it has', () => {
  // As the app measures them, in a window 1920 across: with the chat alone, and with a panel open beside it
  const ALONE = { pane: 189, words: 98 }
  const WITH_PANEL = { pane: 45, words: 37 }

  test('is all it needs beside a chat that has its pane to itself, and none once a panel is open', () => {
    expect(roomFor(ALONE)).toBeGreaterThan(321)
    // What is free beside the message box there is 366
    expect(roomFor(ALONE)).toBeLessThan(366)
    expect(roomFor(WITH_PANEL)).toBe(0)
  })

  test('is less in a pane between the two, and none where the house would be too small to read', () => {
    expect(roomFor({ pane: 165, words: 98 })).toBeGreaterThan(190)
    expect(roomFor({ pane: 165, words: 98 })).toBeLessThan(roomFor(ALONE))
    expect(roomFor({ pane: 145, words: 98 })).toBe(0)
  })

  test('is guessed from the words alone until the app has said more', () => {
    expect(roomFor({})).toBeGreaterThan(300)
    expect(roomFor({ words: 98 })).toBeGreaterThan(300)
    expect(roomFor({ words: 37 })).toBe(0)
  })

  test('leaves the house out altogether, and with it all that moves', () => {
    for (const bare of [draw(START, {}, 0), draw(START, { view: 'hidden' })]) {
      expect(bare.includes('class="walk"')).toBe(false)
      expect(bare.includes('animation')).toBe(false)
      expect(bare.length).toBeGreaterThan(3000)
    }
  })

  test('is given up in a window so much wider than the chat that a panel must be open in it', () => {
    // Panes in letters, as the app gives them
    const crowded = (pixels: number) => crowdedFrom({ pane: Math.floor(pixels / 7.87), words: 98 })
    // The chat beside the sidebar at its widest, and beside none
    for (const [window, sidebar] of [[1920, 430], [2560, 430], [3440, 296], [1512, 0]] as const) expect(crowded(window - sidebar)).toBeGreaterThan(window + 100)
    // With a panel open too, in windows wide enough to keep room for a house beside the words
    for (const [window, sidebar, panel] of [[1920, 296, 440], [2560, 296, 820], [2560, 0, 1000], [3440, 296, 1500]] as const) {
      const pane = window - sidebar - panel
      expect(roomFor({ pane: Math.floor(pane / 7.87), words: 98 })).toBeGreaterThan(0)
      expect(crowded(pane)).toBeLessThan(window)
    }
    expect(scene(PALETTE, HOUSE, ROOM, 2150)).toMatch(/@media \(min-width:2150px\)\{\.low,\.foot\{display:none\}\}/)
    expect(draw(START)).not.toMatch(/display:none/)
  })

  test('is never passed, whatever the size of the window', () => {
    const rules = [...draw(START, {}, 250).matchAll(/@media \(min-width:(\d+)px\)\{\.fit\{transform:scale\(([\d.]+)\)/g)].map(match => [Number(match[1]), Number(match[2])] as const)
    expect(rules.length).toBeGreaterThan(20)
    for (const [width, scale] of rules) for (const at of [width, width + 99]) expect((HOUSE_WIDTH * scale * at) / 1600).toBeLessThan(251)
  })
})

test('no two things in the picture share a name', () => {
  const ids = [...said(START, 'Hi!').matchAll(/ id="([^"]+)"/g)].map(match => match[1])
  expect(ids.length).toBeGreaterThan(6)
  expect(new Set(ids).size).toBe(ids.length)
})

test('its arms never come away from its body', () => {
  const scene = draw(START)
  for (const arm of ['left', 'right']) {
    const reach = [...(new RegExp(`@keyframes ${arm}\\{(.*?\\})\\}`).exec(scene)?.[1] ?? '').matchAll(/translate\((-?[\d.]+)(?:px)?,(-?[\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])] as const)
    expect(reach.length).toBeGreaterThan(20)
    for (const [across, down] of reach) {
      // An arm reaches 4 under the body, whose top is 16 over it
      expect(arm === 'left' ? -across : across).toBeLessThan(4.1)
      expect(down).toBeGreaterThan(-16.1)
    }
  }
})

// Where a scene is held still, the app writes it out longer, and drops one past 131,072 characters
test('the scene stays small enough to draw, however full the house and however the app writes it', () => {
  const at = START * 1000
  const helpers = Array.from({ length: 12 }, (_, post) => ({ id: String(post), task: 'A task with a long name to it', post, since: at - 5000, doneAt: null }))
  const growth = { ...NO_GROWTH, days: 120, commits: 200, greenRuns: 90 }
  for (const state of [{ view: 'leaving', viewAt: at }, { askedAt: at }, { said: { words: 'I can see your code from up here.', at } }] as Partial<House>[]) {
    const drawing = draw(START, { helpers, growth, ...state })
    const longer = drawing.replace(/<(\w+)([^>]*)\/>/g, '<$1$2></$1>').replace(/#[\da-f]{6}/g, 'rgb(000, 000, 000)')
    expect(longer.length).toBeLessThan(128_000)
    expect(longer.length).toBeGreaterThan(drawing.length)
  }
})

test('every class that moves is in the picture', () => {
  const drawing = said(START, 'Hi!')
  for (const [, name] of drawing.matchAll(/\.([a-z]+(?:-[a-z]+)?\d?)\{(?:transform-[a-z]+:[^;}]+;)*animation:/g)) {
    if (['star', 'comet', 'cloud'].includes(name ?? '')) continue
    expect(drawing).toMatch(new RegExp(`class="(?:[a-z-]+ )?${name}"`))
  }
})

// A group whose opacity moves is painted apart and laid over the rest for every frame. Thirty of them once cost three
// times as much as all else in the house.
test('no group comes, goes or blinks by its opacity', () => {
  const at = START * 1000
  const helpers = [0, 1, 2, 3, 4, 5].map(post => ({ id: String(post), task: 'Task', post, since: at, doneAt: null }))
  for (const drawing of [draw(START, { helpers }), draw(START + 60, { askedAt: at }), draw(START + 7)]) {
    const fades = [...drawing.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)].filter(([, , frames]) => frames?.includes('opacity')).map(([, name]) => name)
    expect(fades.length).toBeGreaterThan(5)
    // A helper fades only as it leaves
    for (const name of fades) if (name !== 'leave') expect(drawing).not.toMatch(new RegExp(`<g[^>]* class="${name}"|<g class="${name}"`))
    expect(drawing).not.toMatch(/<g[^>]* opacity=/)
  }
})

// Of all that moves, a clip is the most work to paint
test('nothing in a clip moves', () => {
  for (const [clip] of draw(START).matchAll(/<clipPath.*?<\/clipPath>/g)) expect(clip.includes('class=')).toBe(false)
  expect(/\btranslate:|\bscale:|\brotate:/.test(draw(START))).toBe(false)
})

test('what it says to a click fits over its head, and is said nowhere twice', () => {
  const all = [...HELLOS, ...Object.values(REPLIES).flat()]
  expect(all.length).toBeGreaterThan(60)
  expect(new Set(all).size).toBe(all.length)
  for (const words of all) expect(words.length).toBeLessThan(41)
  // Every one of them comes up, in time
  const heard = new Set(Array.from({ length: 200 }, (_, clicks) => replyTo(clicks, START)))
  for (const words of HELLOS) expect(heard.has(words)).toBe(true)
})

test('it answers a click with something of its own, then something of its room', () => {
  expect(replyTo(0, START)).toBe('Hey, that tickles!')
  const gym = Array.from({ length: Math.floor(LOOP) }, (_, second) => second).find(second => placeAt(second).room === 'gym') ?? 0
  expect(replyTo(1, START + gym)).toMatch(/Leg day/)
  for (let clicks = 0; clicks < 40; clicks += 1) expect(replyTo(clicks, START + clicks * 7).length).toBeGreaterThan(5)
  expect(said(START, 'Hi!')).toMatch(/>Hi!</)
  expect(draw(START).includes('class="reply"')).toBe(false)
  // Drawn again a little later it goes on from there, and once it has been said it is not said again
  const later = (seconds: number) => draw(START + seconds, { said: { words: 'Hi!', at: START * 1000 } })
  expect(later(2)).toMatch(/class="reply" style="animation-delay:-2s"/)
  expect(later(9).includes('>Hi!<')).toBe(false)
})

describe('while something waits on the person', () => {
  const askedAt = (START + 40) * 1000

  test('it stands where it was, and calls', () => {
    const drawings = [0, 30, 300].map(seconds => draw(START + 40 + seconds, { askedAt }))
    for (const drawing of drawings) {
      expect(drawing.includes('class="hail"')).toBe(true)
      expect(drawing.includes('class="walk"')).toBe(false)
      expect(CALLS.some(words => drawing.includes(`>${words}<`))).toBe(true)
      expect(drawing).toMatch(/\.walk\{animation:[^}]* paused\}/)
    }
    const place = (drawing: string) => /class="stay" transform="([^"]+)".*?<g transform="([^"]+)"><g fill/.exec(drawing)?.slice(1, 3).join(' ')
    expect(place(drawings[0] ?? '')).toBeDefined()
    expect(place(drawings[2] ?? '')).toBe(place(drawings[0] ?? ''))
  })

  test('its round waits too, and goes on from there', () => {
    expect(roundOf({ at: askedAt + 90_000, behind: 0, askedAt })).toBe(roundOf({ at: askedAt, behind: 0, askedAt: null }))
    expect(roundOf({ at: askedAt + 90_000, behind: 90_000, askedAt: null })).toBe(roundOf({ at: askedAt, behind: 0, askedAt: null }))
  })
})

describe('coming and going', () => {
  const at = START * 1000

  test('moves the house a floor at a time, and nothing else', () => {
    for (const view of ['leaving', 'coming'] as const) {
      const drawing = draw(START, { view, viewAt: at })
      const delays = [...drawing.matchAll(/class="slide" style="animation-delay:(-?[\d.]+)s"/g)].map(match => Number(match[1]))
      // Six floors from the ground up, and then the companion with its own
      expect(delays).toHaveLength(7)
      const floors = delays.slice(0, 6)
      expect(floors).toEqual([...floors].sort((a, b) => (view === 'coming' ? a - b : b - a)))
      expect(floors).toContain(delays[6])
    }
    expect(draw(START).includes('class="slide"')).toBe(false)
  })

  test('drawn again on the way, goes on from there', () => {
    const delays = (seconds: number) => [...draw(START + seconds, { view: 'leaving', viewAt: at }).matchAll(/class="slide" style="animation-delay:(-?[\d.]+)s"/g)].map(match => Number(match[1]))
    expect((delays(0)[0] ?? 0) - (delays(0.5)[0] ?? 0)).toBeGreaterThan(0.49)
  })

  test('is out over the nearer edge of the window', () => {
    const away = (side: House['side']) => Number(/@keyframes slide\{.*?100%\{transform:translateX\((-?\d+)px/.exec(draw(START, { view: 'leaving', viewAt: at, side }))?.[1])
    expect(away('left')).toBeLessThan(-HOUSE_WIDTH)
    expect(away('right')).toBeGreaterThan(HOUSE_WIDTH)
  })
})

test('the house can stand on either side, with its words the right way round', () => {
  const [left, right] = [draw(START), draw(START, { side: 'right' })]
  expect(left).toMatch(/preserveAspectRatio="xMinYMid slice"/)
  expect(right).toMatch(/preserveAspectRatio="xMaxYMid slice"/)
  // Only the squares across from it are turned over
  expect([...right.matchAll(/matrix\(-1/g)]).toHaveLength(1)
  expect(right.indexOf('matrix(-1')).toBeLessThan(right.indexOf('<text'))
  expect(right).toMatch(/\.fit,\.low\{transform-origin:1600px 500px\}/)
})

describe('the helpers', () => {
  const at = START * 1000
  const helper = (post: number, more = {}) => ({ id: String(post), task: `Task <${post}>`, post, since: at - 5000, doneAt: null, ...more })

  test('take a floor each, and the first one free', () => {
    expect(freePost([])).toBe(0)
    expect(freePost([helper(0), helper(2)])).toBe(1)
    const rooms = Object.keys(FLOORS) as (keyof typeof FLOORS)[]
    const six = [0, 1, 2, 3, 4, 5].map(post => helper(post))
    for (const room of rooms) expect([...crewOf(room, six, at).matchAll(/class="patrol"/g)]).toHaveLength(1)
  })

  test('go under a tag with their task, and say when they are done', () => {
    const drawing = draw(START, { helpers: [helper(0), helper(1, { doneAt: at })] })
    expect(drawing).toMatch(/>Task &lt;0&gt;</)
    expect(drawing).toMatch(/>Done!</)
    expect(drawing.includes('Task &lt;1')).toBe(false)
    // Where it stopped, however often it is drawn again
    const place = (now: number) => /class="patrol halt" style="([^"]+)"/.exec(crewOf('study', [helper(1, { doneAt: at })], now))?.[1]
    expect(place(at)).toBe('animation-delay:-5s')
    expect(place(at + 2000)).toBe(place(at))
  })
})

describe('what grows', () => {
  test('the plant, stage by stage, with the days on its pot', () => {
    const stages = [0, 1, 2, 4, 7, 14, 30, 60, 100].map(stageOf)
    expect(stages).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(plant(34)).toMatch(/>34</)
    expect(new Set([1, 2, 4, 7, 14, 30, 60, 100].map(plant)).size).toBe(8)
    expect(draw(START, { growth: { ...NO_GROWTH, days: 34 } })).toMatch(/>34</)
  })

  test('the shelf: each trophy drawn eight by ten, dark until it is earned', () => {
    expect(new Set(TROPHIES.map(({ id }) => id)).size).toBe(16)
    for (const { picture, name, how } of TROPHIES) {
      expect(picture).toHaveLength(10)
      // Its column on the card is no wider
      expect(how.length).toBeLessThan(25)
      for (const row of picture) expect(row).toMatch(/^[A-Za-z.]{8}$/)
      expect(name.length).toBeLessThan(17)
      // Room for it over the companion's head
      expect(`Trophy! ${name}`.length).toBeLessThan(41)
    }
    const dark = (drawing: string) => [...drawing.matchAll(/#26252c/g)].length
    expect(dark(draw(START))).toBe(16)
    expect(dark(draw(START, { growth: { ...NO_GROWTH, commits: 30 } }))).toBe(14)
  })

  test('the card names them all, and how far each is', () => {
    const { source, width } = trophyCard({ ...NO_GROWTH, commits: 7, days: 1 }, PALETTE)
    for (const { name } of TROPHIES) expect(source.includes(`>${name}<`)).toBe(true)
    expect(source).toMatch(/>7 of 25</)
    expect(source).toMatch(/>Trophies 1 of 16</)
    expect(source).toMatch(/>1 day of work</)
    // As wide as the words of a chat, at most
    expect(width).toBeLessThan(700)
    expect(earned({ ...NO_GROWTH, commits: 7 })).toEqual(['commit'])
  })
})

test('the sky follows the hour and the season', () => {
  expect(skyAt(new Date(2026, 11, 28, 12, 0)).isDay).toBe(true)
  expect(skyAt(new Date(2026, 11, 28, 21, 0)).isDay).toBe(false)
  expect(skyAt(new Date(2026, 11, 28, 16, 20)).isLow).toBe(true)
  const day = (month: number) => {
    const { rise, set } = sunHours(new Date(2026, month, 21))
    return set - rise
  }
  expect(day(5)).toBeGreaterThan(day(11) + 3)
})

test('the sun keeps to the other half of the year in the south', () => {
  const noon = (month: number, zone: { now: number; january: number; july: number }) => sunHours(new Date(2026, month, 21), zone)
  const length = ({ rise, set }: { rise: number; set: number }) => set - rise
  const middle = ({ rise, set }: { rise: number; set: number }) => ((rise + set) / 2).toFixed(1)
  const [north, south] = [{ january: -120, july: -180 }, { january: -660, july: -600 }]
  expect(length(noon(0, { ...north, now: -120 }))).toBeLessThan(11)
  expect(length(noon(0, { ...south, now: -660 }))).toBeGreaterThan(13)
  // Summer time puts noon an hour later, in January there
  expect(middle(noon(0, { ...south, now: -660 }))).toBe('12.7')
  expect(middle(noon(6, { ...south, now: -600 }))).toBe('11.7')
})

test('the small marks are small, and change only on a beat', () => {
  const { source, width, height } = thinker()
  expect(source.length).toBeLessThan(9000)
  expect(source).toMatch(/^<svg .*<\/svg>$/)
  expect(width).toBeLessThan(60)
  expect(height).toBeLessThan(28)
  for (const [, ease] of source.matchAll(/animation:\w+ [\d.]+s (\S+) infinite/g)) expect(ease).toBe('step-end')
  expect(houseIcon(true, '#fff', '#fd0')).not.toBe(houseIcon(false, '#fff', '#fd0'))
})

describe('the sign', () => {
  const says = (facts: Partial<Facts>, letters: number) => rowsOf({ ...FACTS, ...facts }, letters, PALETTE).map(row => row.map(({ text }) => text))

  test('has the limits in one row, and in the other what waits, as far as there is room', () => {
    const wide = says({}, lettersIn(460))
    expect(wide[0]?.[0]).toMatch(/^5h 28%, resets \d\d:30$/)
    expect(wide[0]?.[1]).toBe('week 85%')
    expect(wide[1]).toEqual(['✓ ctest: 12 passed', '↑2 to push'])
    expect(says({ run: null }, lettersIn(460))[1]).toEqual(['↑2 to push', '3 uncommitted'])
    // The smallest house there is has a sign too
    expect(says({ run: null }, lettersIn(190))).toEqual([['5h 28%', 'week 85%'], ['↑2 to push']])
  })

  test('takes no more rows than it needs, and always has its switch', () => {
    const none = { limits: [], run: null, ahead: 0, changed: 0 }
    expect(says(none, 40)).toEqual([[]])
    expect(says({ run: null, ahead: 0, changed: 0 }, 60)).toHaveLength(1)
    for (const facts of [none, FACTS]) for (const [isShown, word] of [[true, 'hide'], [false, 'show']] as const) expect(sign(facts, isShown, 'left', 322, PALETTE)).toMatch(new RegExp(`>${word}<`))
  })

  test('fits the room, on either side', () => {
    for (const room of [190, 212, 260, 322, 460]) for (const side of ['left', 'right'] as const) {
      const [, x = '', width = ''] = /<rect x="(-?[\d.]+)" y="-?[\d.]+" width="([\d.]+)"/.exec(sign({ ...FACTS, run: { label: 'x'.repeat(30), hasPassed: false } }, true, side, room, PALETTE)) ?? []
      expect(Number(width)).toBeLessThan(room)
      expect(Math.abs((side === 'left' ? Number(x) : -Number(x) - Number(width)) - 8)).toBeLessThan(0.2)
    }
  })

  test('is there with the house gone, and with nothing that moves', () => {
    const drawing = draw(START, { view: 'hidden' })
    expect(drawing).toMatch(/>show</)
    expect(drawing).toMatch(/>week 85%</)
    expect(drawing).not.toMatch(/animation|transition|@keyframes/)
    expect(draw(START, {}, 0)).not.toMatch(/>hide</)
  })

  test('has the foot of the window to itself, whatever the shape of the window', () => {
    const rules = [...draw(START).matchAll(/min-aspect-ratio:(\d+)\/100\)\{\.foot\{transform:translate\(0px,([\d.]+)px\)\}(?:\.low\{transform:scale\(([\d.]+)\)\})?/g)].map(match => [Number(match[1]), Number(match[2]), Number(match[3] ?? 1)] as const)
    expect(rules.length).toBeGreaterThan(10)
    rules.forEach(([aspect, foot, scale], index) => {
      const next = rules[index + 1]?.[0] ?? aspect + 50
      // The lowest that the window shows, where it is at its widest for this step: the sign stands on it, the house over it
      expect(Math.abs(foot - 500 - 80_000 / next)).toBeLessThan(0.2)
      expect(500 + (FLOORS.study - 500) * scale).toBeLessThan(foot - 59)
    })
  })

  test('is told from the house by where the click is', () => {
    expect(clickedOn({ x: 0.05, y: 62 / 64 }, 'left')).toBe('sign')
    expect(clickedOn({ x: 0.95, y: 62 / 64 }, 'right')).toBe('sign')
    expect(clickedOn({ x: 0.05, y: 0.5 }, 'left')).toBe('house')
    // The chat's own foot, and the margin across from the house, are nobody's
    for (const [x, y] of [[0.5, 62 / 64], [0.95, 62 / 64], [0.95, 0.5]] as const) expect(clickedOn({ x, y }, 'left')).toBeNull()
  })
})
