import { describe, expect, mock, test } from 'claude-code/testing'
import type { On, ThemeSetArgs } from 'claude-code'

import { FAREWELL } from '../hooks/house/helpers'
import { MOVING } from '../hooks/house/scene'

const BAND = {
  plugin: 'pixel-loft', component: 'AbovePrompt', surface: 'desktop',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 140, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
const PROMPT = { plugin: 'pixel-loft', surface: 'desktop', component: 'UserMessage', props: { text: 'שלום', origin: { kind: 'composer' }, isExpanded: false } } as const

const BACKDROP = { plugin: 'pixel-loft', surface: 'desktop', component: 'Backdrop', requestId: 'house', props: { scene: 'loft', plugin: 'pixel-loft', glass: { blur: 0, opacity: 0 } } } as const

type Agents = { id: string; status: string }[]
type Stored = Readonly<Record<string, unknown>>

// Hooks that stand for the engine beneath the mod, and what they were asked
function engine(on: On, { stored = {}, refusesStyle = false, hasGit = true, answers = {} }: { stored?: Stored; refusesStyle?: boolean; hasGit?: boolean; answers?: Record<string, string> } = {}) {
  const asked: { themes: ThemeSetArgs[]; clears: number; agents: Agents } = { themes: [], clears: 0, agents: [] }
  const clock = mock.clock(on, { now: new Date(2026, 11, 28, 12).getTime() })
  mock.store(on, stored)
  on('command.register', () => ({ value: { command: 'loft' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200_000, tokens: 84_000, percent: 42 }, rateLimits: [{ kind: 'five_hour', percentUsed: 31 }] } }))
  on('process.run', (_, e) => ({ value: { exitCode: hasGit ? 0 : 128, stdout: !hasGit ? '' : e.argv.includes('status') ? '## feature/search...origin/feature/search [ahead 2]\n M src/a.cpp\n?? b.ts\n' : '12\t3\tsrc/a.cpp\n', stderr: '' } }) as never)
  on('tool.call', (_, e) => ({ result: {}, text: 'command' in e ? (answers[String(e.command)] ?? '1 failed, 20 passed in 0.31s') : 'ok' }) as never)
  on('theme.set', (_, e) => {
    if (refusesStyle && e.style !== undefined) return { deny: 'no style here' } as never
    asked.themes.push(e as never)
    return { value: { isDrawn: true, requestId: 'theme' } } as never
  })
  on('theme.clear', () => {
    asked.clears += 1
    return { value: { isDrawn: false, reason: 'cleared' } } as never
  })
  on('agent.list', () => ({ value: asked.agents }) as never)
  on('agent.spawn', (_, e) => ({ model: 'claude-opus-5-6', agentId: `agent-${e.description}` }) as never)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.render', (_$, e) => _$.ui.resolve(e).Text({ children: ['engine-row'] }))
  return { ...asked, asked, clock }
}

// The house as it is drawn now
type Drawing = { find: (query: { type: string }) => Promise<{ props: { source?: unknown } } | undefined>; unmount: () => Promise<void> }
async function drawn($: object) {
  const ui = await ($ as { ui: { mount: (what: typeof BACKDROP) => Promise<Drawing> } }).ui.mount(BACKDROP)
  const source = String((await ui.find({ type: 'Svg' }))?.props.source)
  await ui.unmount()
  return source
}

const START = { cwd: 'C:\\p\\demo', surface: 'desktop', isInteractive: true } as const

test('a session wears the look', async ($, on) => {
  const { themes } = engine(on)
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)

  expect(themes).toHaveLength(1)
  expect(themes[0]?.overrideColorScheme).toBe('dark')
  expect(themes[0]?.colors?.codeTheme?.dark).toBe('vscode-dark')
  await ui.unmount()
})

test('the band has the limits and what waits to be committed and pushed', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const ui = await $.ui.mount(BAND)

  for (const text of ['5h 31%', '↑2 to push', /^2 uncommitted/]) {
    expect(await ui.find({ type: 'Text', text } as never)).toBeDefined()
  }
  // As full as the limit is, under its words
  expect(await ui.find({ type: 'Box', width: '31%' } as never)).toBeDefined()
  // What the app itself already shows stays out
  expect(await ui.find({ type: 'Text', text: /opus|demo|84k|a\.cpp|b\.ts/ } as never)).toBeUndefined()
  await ui.unmount()
})

test('a narrow window keeps one row, and gives up the least of it first', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 34 } })
  expect(await ui.find({ type: 'Text', text: '5h 31%' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '↑2 to push' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /uncommitted/ } as never)).toBeUndefined()
  await ui.unmount()
})

test('a test run reaches the band', async ($, on) => {
  engine(on, { hasGit: false })
  await $.session.start(START)
  await $.tool.call({ tool: 'Bash', tool_use_id: 'b', command: 'pytest -q' } as never)
  const ui = await $.ui.mount(BAND)

  expect(await ui.find({ type: 'Text', text: /^pytest: 1 failed, \d\d:\d\d$/ } as never)).toBeDefined()
  expect(await ui.find({ type: 'Svg', alt: 'Failed' } as never)).toBeDefined()
  await ui.unmount()
})

test('code in a reply gets a tab and numbered lines, and the words stay words', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const reply = { plugin: 'pixel-loft', surface: 'desktop', component: 'AssistantMessage', requestId: 'm' } as const
  const ui = await $.ui.mount({ ...reply, props: { text: 'Here:\n\n```cpp\n// src/parser.cpp\nint a;\n```\n\nDone', isFirstOfReply: true } })
  const code = await ui.find({ type: 'Code' })
  expect(code?.props).toMatchObject({ source: '// src/parser.cpp\nint a;', language: 'cpp', startLine: 1 })
  expect(await ui.find({ type: 'Text', text: 'src/parser.cpp' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '2 lines' })).toBeDefined()
  expect((await ui.find({ type: 'Markdown' }))?.props.text).toBe('Here:')
  await ui.unmount()

  // A Run button and the direction of Hebrew are the app's to give
  for (const text of ['```powershell\ngit status\n```', 'הנה:\n\n```cpp\nint a;\n```']) {
    const own = await $.ui.mount({ ...reply, requestId: text, props: { text, isFirstOfReply: true } })
    expect(await own.find({ type: 'Code' })).toBeUndefined()
    expect(await own.find({ type: 'Markdown' })).toBeUndefined()
    expect(await own.find({ type: 'Text', text: 'engine-row' })).toBeDefined()
    await own.unmount()
  }
})

test('an app that refuses the message style still gets the colors', async ($, on) => {
  const { asked } = engine(on, { refusesStyle: true })
  await $.session.start(START)
  // The second try runs on after the start has answered; drawing the band waits for it
  const ui = await $.ui.mount(BAND)
  await ui.unmount()
  expect(asked.themes).toHaveLength(1)
  expect(asked.themes[0]?.style).toBeUndefined()
  expect(asked.themes[0]?.colors).toBeDefined()
})

test('/loft off takes all of it off, and a stored off stays off', async ($, on) => {
  const { asked, clock } = engine(on)
  await $.session.start(START)
  await clock.advance(0)
  await $.command.run({ command: 'loft', args: 'pink' } as never)
  expect(asked.themes).toHaveLength(1)
  await $.command.run({ command: 'loft', args: 'off' } as never)
  expect(asked.clears).toBe(1)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: '5h 31%' })).toBeUndefined()
  expect(await ui.find({ key: 'house' })).toBeUndefined()
  await ui.unmount()

  await $.session.start(START)
  expect(asked.themes).toHaveLength(1)
  await $.command.run({ command: 'loft', args: 'on' } as never)
  expect(asked.themes).toHaveLength(2)
})

test('/loft where there is no room for a house says so, and does not hide it', async ($, on) => {
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(MOVING * 1000 + 50)
  const measure = async (pane: number) => {
    const beside = { plugin: 'pixel-loft', surface: 'desktop', component: 'BesidePrompt', requestId: 'beside', viewport: { columns: 98, rows: 60 } }
    const side = await $.ui.mount({ ...beside, props: { maxColumns: 0, floatRows: 0, floatColumns: pane, isWorking: false, view: {} } } as never)
    await side.unmount()
    const band = await $.ui.mount({ ...BAND, viewport: { columns: 98, rows: 60 } } as never)
    await band.unmount()
  }
  const loft = async (args = '') => (await $.command.run({ command: 'loft', args } as never) as { text?: string }).text
  // A chat 960 across: the words fill most of it
  await measure(122)
  expect(await drawn($)).not.toMatch(/class="walk"/)
  for (const wish of ['', 'show', 'hi']) expect(await loft(wish)).toMatch(/no room for the house/)
  // With room again, it is there
  await measure(189)
  expect(await drawn($)).toMatch(/class="walk"/)
  expect(await loft()).toMatch(/hidden/)
})

describe('the button', () => {
  test('sends the house away and brings it back, each in one move', async ($, on) => {
    const { clock } = engine(on)
    await $.session.start(START)
    // It comes in with the session
    expect(await drawn($)).toMatch(/class="slide"/)
    await clock.advance(MOVING * 1000 + 50)
    expect(await drawn($)).toMatch(/class="walk"/)
    expect(await drawn($)).not.toMatch(/class="slide"/)

    const ui = await $.ui.mount(BAND)
    expect((await ui.find({ key: 'house' }))?.props.label).toBe('Hide the house')
    await ui.press({ key: 'house' })
    expect(await drawn($)).toMatch(/class="slide"/)
    expect((await ui.find({ key: 'house' }))?.props.label).toBe('Show the house')
    await clock.advance(MOVING * 1000 + 50)
    expect(await drawn($)).not.toMatch(/animation/)

    await ui.press({ key: 'house' })
    expect(await drawn($)).toMatch(/class="slide"/)
    await clock.advance(MOVING * 1000 + 50)
    expect(await drawn($)).toMatch(/class="walk"/)
    await ui.unmount()
  })

  test('turns it about halfway, with no jump', async ($, on) => {
    const { clock } = engine(on)
    await $.session.start(START)
    await clock.advance(5000)
    await $.command.run({ command: 'loft', args: '' } as never)
    await clock.advance(500)
    await $.command.run({ command: 'loft', args: '' } as never)
    const delays = [...(await drawn($)).matchAll(/class="slide" style="animation-delay:(-?[\d.]+)s"/g)].map(match => Number(match[1]))
    // Half a second of the way out is all there is to come back
    expect(Math.min(...delays)).toBeLessThan(-0.6)
    await clock.advance(MOVING * 1000)
    expect(await drawn($)).toMatch(/class="walk"/)
    expect(await drawn($)).not.toMatch(/class="slide"/)
  })

  test('is remembered, and is there only where a house would fit', async ($, on) => {
    engine(on, { stored: { isHidden: true } })
    await $.session.start(START)
    expect(await drawn($)).not.toMatch(/class="walk"/)
    const ui = await $.ui.mount(BAND)
    expect((await ui.find({ key: 'house' }))?.props.label).toBe('Show the house')
    await ui.unmount()

    const narrow = await $.ui.mount({ ...BAND, viewport: { columns: 37, rows: 60 } } as never)
    expect(await narrow.find({ key: 'house' })).toBeUndefined()
    await narrow.unmount()
  })
})

test('it stands and calls while a question is open, and goes on from there', async ($, on) => {
  let answer = () => {}
  // Before the others, or their answer to every tool would be the one it gets
  on('tool.call', { tool: 'AskUserQuestion' }, async () => {
    await new Promise<void>(done => {
      answer = done
    })
    return { result: {}, text: 'blue' } as never
  })
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(20_000)
  const walk = (source: string) => /\.walk\{animation:walk [\d.]+s linear (-[\d.]+s)/.exec(source)?.[1]
  const asking = $.tool.call({ tool: 'AskUserQuestion', tool_use_id: 'q', questions: [] } as never)
  await clock.advance(0)
  const first = await drawn($)
  expect(first).toMatch(/class="hail"/)
  await clock.advance(60_000)
  answer()
  await asking
  await clock.advance(0)
  const next = await drawn($)
  expect(next).not.toMatch(/class="hail"/)
  // A minute has gone by, and none of its round
  expect(walk(next)).toBe(walk(first))
})

describe('the shelf', () => {
  const COMMAND = 'git commit -m "Add the parser"'

  test('gets a trophy, and it says so', async ($, on) => {
    engine(on, { answers: { [COMMAND]: '[main 1a2b3c4] Add the parser\n' } })
    await $.session.start(START)
    await $.tool.call({ tool: 'Bash', tool_use_id: 'b', command: COMMAND } as never)
    expect(await drawn($)).toMatch(/>Trophy! First commit</)
  })

  test('counts a run that was red and is green', async ($, on) => {
    const { clock } = engine(on, { answers: { 'pytest -q': '1 failed, 20 passed in 0.31s', 'pytest -x': '21 passed in 0.30s' } })
    await $.session.start(START)
    await $.tool.call({ tool: 'Bash', tool_use_id: 'a', command: 'pytest -q' } as never)
    await clock.advance(9000)
    expect(await drawn($)).not.toMatch(/Trophy/)
    await $.tool.call({ tool: 'Bash', tool_use_id: 'b', command: 'pytest -x' } as never)
    expect(await drawn($)).toMatch(/>Trophy! Red to green</)
    await $.command.run({ command: 'loft', args: 'trophies' } as never)
    const ui = await $.ui.mount(BAND)
    const card = await ui.find({ type: 'Svg', alt: 'Trophies' } as never)
    expect(String(card?.props.source)).toMatch(/Trophies 2 of 16/)
    await ui.unmount()
    // A narrow chat has it smaller, and still has it
    const narrow = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 50 } })
    expect(Number((await narrow.find({ type: 'Svg', alt: 'Trophies' } as never))?.props.width)).toBeLessThan(361)
    await narrow.unmount()
  })
})

test('a day of work grows the plant', async ($, on) => {
  engine(on, { stored: { growth: { days: 6, lastDay: '2026-12-27', streak: 6, longestStreak: 6 } } })
  mock.session(on)
  await $.session.start(START)
  expect(await drawn($)).toMatch(/>6</)
  await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: 'שלום' }] }, door: 'prompt', origin: { kind: 'composer' }, uuid: 'row-1' } as never)
  const source = await drawn($)
  expect(source).toMatch(/>7</)
  expect(source).toMatch(/>Trophy! 7 days in a row</)
})

test('an agent moves in while it works, and says when it is done', async ($, on) => {
  const { asked, clock } = engine(on)
  await $.session.start(START)
  asked.agents = [{ id: 'agent-Explore the parser', status: 'running' }]
  await $.agent.spawn({ tool_use_id: 'a', prompt: 'Look', description: 'Explore the parser', subagentType: 'Explore' } as never)
  await clock.advance(0)
  expect(await drawn($)).toMatch(/>Explore the parser</)
  await $.turn.start({ turnId: 't', text: 'x' } as never)
  await clock.advance(0)
  expect(await drawn($)).toMatch(/>Explore the parser</)
  asked.agents = [{ id: 'agent-Explore the parser', status: 'completed' }]
  await $.turn.start({ turnId: 'u', text: 'x' } as never)
  await clock.advance(0)
  expect(await drawn($)).toMatch(/>Done!</)
  await clock.advance(FAREWELL * 1000 + 50)
  expect(await drawn($)).not.toMatch(/class="patrol/)
})

test('the companion answers, each time with something else', async ($, on) => {
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(5000)
  const says = async () => /class="r"[^>]*>(.*?)</.exec(await drawn($))?.[1]
  expect(await says()).toBeUndefined()
  await $.command.run({ command: 'loft', args: 'hi' } as never)
  const first = await says()
  expect(first).toBe('Hey, that tickles!')
  await $.command.run({ command: 'loft', args: 'hi' } as never)
  expect(await says()).toBeDefined()
  expect(await says()).not.toBe(first)
  await clock.advance(9000)
  await $.command.run({ command: 'loft', args: 'right' } as never)
  expect(await says()).toBeUndefined()
  expect(await drawn($)).toMatch(/xMaxYMid/)
})

test('the backdrop is one the engine takes, on every surface that draws it', async ($, on) => {
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(5000)
  await $.command.run({ command: 'loft', args: 'hi' } as never)
  expect((await drawn($)).length).toBeGreaterThan(80_000)
  // A phone has no margin for a house, and gets the rest
  const phone = await $.ui.mount({ ...BACKDROP, surface: 'mobile', requestId: 'phone' } as never)
  const source = String((await phone.find({ type: 'Svg' } as never))?.props.source)
  expect(source).not.toMatch(/class="walk"/)
  expect(source.length).toBeGreaterThan(3000)
  await phone.unmount()
})

test('the house gives way when a panel leaves the chat narrow, and comes back', async ($, on) => {
  const { clock } = engine(on)
  await $.session.start(START)
  await clock.advance(5000)
  // The backdrop is as wide as the window all along
  const backdrop = { plugin: 'pixel-loft', surface: 'desktop', component: 'Backdrop', requestId: 'house', viewport: { columns: 268, rows: 60 }, props: BACKDROP.props }
  const beside = { plugin: 'pixel-loft', surface: 'desktop', component: 'BesidePrompt', requestId: 'beside' }
  const hasHouse = async (words: number, pane: number) => {
    const viewport = { columns: words, rows: 60 }
    const band = await $.ui.mount({ ...BAND, viewport } as never)
    const side = await $.ui.mount({ ...beside, viewport, props: { maxColumns: 0, floatRows: 0, floatColumns: pane, isWorking: false, view: {} } } as never)
    const ui = await $.ui.mount(backdrop as never)
    const { source } = (await ui.find({ type: 'Svg' }))?.props ?? {}
    for (const drawn of [ui, side, band]) await drawn.unmount()
    return String(source).includes('class="walk"')
  }
  // As the app measures a window 1920 across, alone and with a panel open
  expect(await hasHouse(98, 189)).toBe(true)
  expect(await hasHouse(37, 45)).toBe(false)
  expect(await hasHouse(98, 189)).toBe(true)
  // A question on screen makes it say 0, which changes nothing
  expect(await hasHouse(98, 0)).toBe(true)
})

test('the working mark stands over its words where the chat is narrow', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const spinner = { plugin: 'pixel-loft', surface: 'desktop', component: 'Spinner', requestId: 's', props: { word: 'Thinking', message: null } }
  for (const [columns, direction] of [[37, 'column'], [98, 'row']] as const) {
    const ui = await $.ui.mount({ ...spinner, viewport: { columns, rows: 60 } } as never)
    expect((await ui.find({ type: 'Box' }))?.props.flexDirection).toBe(direction)
    expect(await ui.find({ type: 'Text', text: 'engine-row' })).toBeDefined()
    await ui.unmount()
  }
})

test('a prompt is led by its time, and keeps its own row', async ($, on) => {
  engine(on)
  mock.session(on)
  await $.session.start(START)
  await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: 'שלום' }] }, door: 'prompt', origin: { kind: 'composer' }, uuid: 'row-1' } as never)

  // Drawn under its id, or with a word before it where it waited its turn
  for (const requestId of ['row-1', 'received:row-1']) {
    const ui = await $.ui.mount({ ...PROMPT, requestId })
    expect(await ui.find({ type: 'Text', text: /^\/\/ you, \d\d:\d\d$/ } as never)).toBeDefined()
    expect(await ui.find({ type: 'Text', text: 'engine-row' })).toBeDefined()
    await ui.unmount()
  }
  const older = await $.ui.mount({ ...PROMPT, requestId: 'older' })
  expect(await older.find({ type: 'Text', text: '// you' })).toBeDefined()
})

test("a background task's notice stays as the app draws it", async ($, on) => {
  engine(on)
  await $.session.start(START)
  const ui = await $.ui.mount({ ...PROMPT, requestId: 'x', props: { ...PROMPT.props, origin: { kind: 'task-notification' } } })
  expect(await ui.find({ type: 'Text', text: '// you' })).toBeUndefined()
  await ui.unmount()
})

test('a tool row says how it went', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const row = { tool_use_id: 't', tool: 'Bash', input: {}, isRunning: false, isErrored: false, isInterrupted: false }
  const alts: unknown[] = []
  for (const state of [{}, { isRunning: true }, { isErrored: true }]) {
    const ui = await $.ui.mount({ plugin: 'pixel-loft', surface: 'desktop', component: 'ToolUse', requestId: 't', props: { ...row, ...state } })
    alts.push((await ui.find({ type: 'Svg' }))?.props.alt)
    expect(await ui.find({ type: 'Text', text: 'engine-row' })).toBeDefined()
    await ui.unmount()
  }
  expect(alts).toEqual(['Done', 'Running', 'Failed'])
})

test('a group of tool calls stays as the app draws it', async ($, on) => {
  engine(on)
  await $.session.start(START)
  const call = { tool_use_id: 't', tool: 'Bash', input: {}, isRunning: false, isErrored: false, isInterrupted: false }
  const ui = await $.ui.mount({ plugin: 'pixel-loft', surface: 'desktop', component: 'ToolGroup', requestId: 'g', props: { calls: [call], isExpanded: false } } as never)
  // The app draws the group's own line, and puts what a mod adds on another under it
  expect(await ui.find({ type: 'Svg' } as never)).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'engine-row' } as never)).toBeDefined()
  await ui.unmount()
})

test('the app is asked to draw anew around every turn, but not around the turns of agents', async ($, on) => {
  engine(on)
  let count = 0
  on('ui.invalidate', (_, e, next) => {
    count += 1
    return next(e)
  })
  await $.session.start(START)
  const before = count
  await $.turn.start({ turnId: 't', text: 'x' } as never)
  await $.turn.complete({ turnId: 't', answer: 'x' } as never)
  expect(count - before).toBe(2)
  await $.turn.start({ turnId: 'u', text: 'x', agentId: 'a' } as never)
  expect(count - before).toBe(2)
})
