import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Facts, Growth, House } from '../types'
import { NO_GROWTH, asGrowth, earned } from './growth'
import { FAREWELL, freePost } from './house/helpers'
import { MOVING, replyTo, roundOf } from './house/scene'
import { TROPHIES } from './house/trophies'

// What happens to the house. All of it is held as one value, and each change to it is a new drawing.

export const NO_FACTS: Facts = { limits: [], run: null, ahead: 0, changed: 0 }
const NEW: House = { at: 0, behind: 0, askedAt: null, view: 'hidden', viewAt: 0, side: 'left', said: null, helpers: [], growth: NO_GROWTH, facts: NO_FACTS }
const house = atom({ plugin: 'pixel-loft', key: 'house' } as const, NEW)

// A drawing that reads it is drawn again when it changes
export async function houseNow($: EngineInterface): Promise<House> {
  const held = await read($, house)
  // A session that an older version of the mod began holds a house without them
  return { ...held, facts: held.facts ?? NO_FACTS }
}

type Change = (held: House, now: number) => Partial<House>

// A drawing starts its motion from the moment it is made for, so that moment goes in with every change
export async function redraw($: EngineInterface, change: Change = () => ({})) {
  const now = await $.clock.now()
  await update($, house, held => ({ ...held, at: now, ...change(held, now) }))
}

function later($: EngineInterface, seconds: number, work: () => Promise<void>) {
  $.clock.after(seconds * 1000, () => void work().catch(error => $.ui.log(String(error))))
}

// The app's sidebar is on the left, and in a language read from the right it is on the right. The house stands across
// the window from it.
const READ_FROM_THE_RIGHT = /^(?:ar|ckb|dv|fa|he|iw|ps|sd|ug|ur|yi)\b/
export const sideFor = (locale: string): House['side'] => (READ_FROM_THE_RIGHT.test(locale) ? 'left' : 'right')

// Its round goes on from where it stood
const resumed = ({ askedAt, behind }: House, now: number): Partial<House> => (askedAt === null ? {} : { askedAt: null, behind: behind + now - askedAt })

// At every start of a session, and after a reload of the mod, which finds the house as it was
export async function open($: EngineInterface) {
  const [side, isHidden, growth] = await Promise.all([$.store.get('side'), $.store.get('isHidden'), $.store.get('growth')])
  asks.clear()
  const isNew = (await read($, house)).at === 0
  await redraw($, (held, now) => ({
    ...resumed(held, now),
    side: side === 'left' || side === 'right' ? side : sideFor(Intl.DateTimeFormat().resolvedOptions().locale),
    said: null,
    helpers: held.helpers.filter(({ doneAt }) => doneAt === null),
    growth: asGrowth(growth),
    facts: held.facts ?? NO_FACTS,
    view: isHidden === true || isNew ? 'hidden' : 'shown',
  }))
  if (isNew && isHidden !== true) await slide($, 'coming')
}

async function slide($: EngineInterface, view: 'coming' | 'leaving') {
  let started = 0
  await redraw($, (held, now) => {
    // Turned about halfway, it goes back from where it has got to
    const isMoving = held.view === 'coming' || held.view === 'leaving'
    started = isMoving ? now - Math.max(0, MOVING * 1000 - (now - held.viewAt)) : now
    return { view, viewAt: started, said: null }
  })
  later($, MOVING, async () => {
    const held = await read($, house)
    if (held.view === view && held.viewAt === started) await redraw($, () => ({ view: view === 'coming' ? 'shown' : 'hidden' }))
  })
}

export const isShown = ({ view }: House) => view === 'shown' || view === 'coming'

// Hidden here is hidden in the sessions to come too, until it is asked back
export async function show($: EngineInterface, isWanted: boolean) {
  await $.store.set('isHidden', !isWanted)
  if (isShown(await read($, house)) !== isWanted) await slide($, isWanted ? 'coming' : 'leaving')
}

// Another session may have hidden it since, or asked it back
export async function follow($: EngineInterface) {
  const isHidden = (await $.store.get('isHidden')) === true
  if (isShown(await read($, house)) === isHidden) await slide($, isHidden ? 'leaving' : 'coming')
}

export async function stand($: EngineInterface, side: House['side']) {
  await $.store.set('side', side)
  await redraw($, () => ({ side }))
}

// What the sign says. Most news changes nothing on it, and then nothing is drawn.
export async function tell($: EngineInterface, news: Partial<Facts>) {
  const { facts } = await houseNow($)
  const told = { ...facts, ...news }
  if (JSON.stringify(told) !== JSON.stringify(facts)) await redraw($, held => ({ facts: { ...(held.facts ?? NO_FACTS), ...news } }))
}

// What waits on the person, each under a name of its own. While anything does, it stands still and calls.
const asks = new Set<string>()
export async function ask($: EngineInterface, name: string, isOpen: boolean) {
  const wasAsking = asks.size > 0
  if (isOpen) asks.add(name)
  else asks.delete(name)
  const isAsking = asks.size > 0
  if (isAsking !== wasAsking) await redraw($, (held, now) => (isAsking ? { askedAt: now, said: null } : resumed(held, now)))
}
export async function answered($: EngineInterface) {
  for (const name of [...asks]) await ask($, name, false)
}

// Counts more of the person's work, and says so where that earns them a trophy. Sessions share the counts, so a write
// that another got ahead of is tried again on what that one left.
export async function grow($: EngineInterface, change: (growth: Growth) => Growth, words?: string) {
  for (let tries = 0; tries < 5; tries += 1) {
    const { value, version } = await $.store.get('growth', { isVersioned: true })
    const before = asGrowth(value)
    const growth = change(before)
    if (growth === before) return
    const { isSet } = await $.store.set('growth', growth, { ifVersion: version })
    if (!isSet) continue
    const had = earned(before)
    const won = TROPHIES.filter(({ id }) => earned(growth).includes(id) && !had.includes(id)).at(-1)
    const line = won ? `Trophy! ${won.name}` : words
    // With nothing new to see, it is not drawn anew
    if (line === undefined && growth.days === before.days) await update($, house, held => ({ ...held, growth }))
    else await redraw($, (_, now) => ({ growth, ...(line === undefined ? {} : { said: { words: line, at: now } }) }))
    return
  }
}

// It says something back to a click
export async function greet($: EngineInterface) {
  const held = await read($, house)
  const now = await $.clock.now()
  await grow($, growth => ({ ...growth, clicks: growth.clicks + 1 }), replyTo(held.growth.clicks, roundOf({ ...held, at: now })))
}

export async function join($: EngineInterface, id: string, task: string) {
  const { helpers } = await read($, house)
  if (helpers.some(helper => helper.id === id && helper.doneAt === null)) return
  await redraw($, (held, now) => {
    const others = held.helpers.filter(helper => helper.id !== id)
    return { helpers: [...others, { id, task, post: freePost(others), since: now, doneAt: null }] }
  })
  const crew = (await read($, house)).helpers.filter(({ doneAt }) => doneAt === null).length
  await grow($, growth => (crew > growth.crew ? { ...growth, crew } : growth))
}

export async function leave($: EngineInterface, id: string) {
  const { helpers } = await read($, house)
  if (!helpers.some(helper => helper.id === id && helper.doneAt === null)) return
  await redraw($, (held, now) => ({ helpers: held.helpers.map(helper => (helper.id === id ? { ...helper, doneAt: now } : helper)) }))
  later($, FAREWELL, () => redraw($, held => ({ helpers: held.helpers.filter(helper => helper.id !== id || helper.doneAt === null) })))
}

// An agent that ended with nothing said of it leaves too
const AT_WORK = new Set(['pending', 'running', 'waiting'])
export async function muster($: EngineInterface) {
  const { helpers } = await read($, house)
  if (!helpers.some(({ doneAt }) => doneAt === null)) return
  const working = new Set((await $.agent.list()).filter(({ status }) => AT_WORK.has(status)).map(({ id }) => id))
  for (const { id, doneAt } of helpers) if (doneAt === null && !working.has(id)) await leave($, id)
}

