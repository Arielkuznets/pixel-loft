import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import { trophyCard } from './card'
import { thinker } from './draw'
import { earned, gitWork, sent, wrote } from './growth'
import { type ChatWidth, crowdedFrom, roomFor } from './house/scene'
import { clickedOn } from './house/sign'
import { TROPHIES } from './house/trophies'
import { answered, ask, follow, greet, grow, houseNow, isShown, join, leave, muster, open, redraw, show, stand, tell } from './loft'
import { LOOK, backdropOf } from './look'
import { PALETTE } from './palette'
import { languageOf, splitReply } from './reply'
import { WISHES_TEXT, clockTime, readGit, readRun, wishOf } from './words'

const isOn = atom({ plugin: 'pixel-loft', key: 'isOn' } as const, false)
const sentAt = { plugin: 'pixel-loft', key: 'sentAt' } as const

// About the width of a letter of the app's code font, in the drawings' pixels
const CELL = 7.2
// The sky is drawn for a moment, and the board has the quotes of this round and the next
const REDRAW_MINUTES = 2.5
// A chat of fewer letters across than this is a narrow one
const NARROW = 80
const NO_ROOM = 'there is no room for the house beside this chat. Widen the window, or close the sidebar or a panel.'
// Rows that arrive as the person's but were sent by something else
const NOT_TYPED = new Set(['task-notification', 'scheduled-trigger', 'peer', 'peer-send-message'])

// The backdrop fills the window, whatever panels are open in it, so only what is drawn in the chat itself can tell how
// wide the chat is
let chat: ChatWidth = {}

function noteWidth($: EngineInterface, seen: ChatWidth) {
  const before = chat
  chat = { ...chat, ...seen }
  if (roomFor(chat) !== roomFor(before) || crowdedFrom(chat) !== crowdedFrom(before)) $.ui.invalidate('ui.render')
}

// Nobody waits for it, and a failure is a line in the log
function aside($: EngineInterface, work: Promise<unknown>) {
  void work.catch(error => $.ui.log(String(error)))
}

async function run($: EngineInterface, command: string[]) {
  try {
    const done = await $.process.run(command, { timeoutMs: 3000 })
    return done.exitCode === 0 ? done.stdout : ''
  } catch {
    return ''
  }
}

// One reading at a time: a burst of tool calls asks for many
let isReadingRepo = false

async function refreshRepo($: EngineInterface) {
  if (isReadingRepo) return
  isReadingRepo = true
  try {
    await tell($, readGit(await run($, ['git', 'status', '--porcelain=v1', '--branch', '--no-renames'])))
  } finally {
    isReadingRepo = false
  }
}

// The two that the sign has a place for
const TOLD_LIMITS = new Set(['five_hour', 'seven_day'])
async function saveLimits($: EngineInterface, measured: readonly SessionRateLimit[]) {
  await tell($, {
    limits: measured.filter(({ kind }) => TOLD_LIMITS.has(kind)).map(({ kind, percentUsed, resetsAt }) => ({ kind, percent: Math.round(percentUsed), resetsAt: resetsAt ?? null })),
  })
}

async function wear($: EngineInterface, isWanted: boolean) {
  await update($, isOn, () => isWanted)
  if (!isWanted) {
    await $.theme.clear()
    return
  }
  try {
    await $.theme.set(LOOK)
  } catch (error) {
    // An app that takes no message style still takes the colors and the backdrop
    $.ui.log(`the message style was refused: ${String(error)}`)
    const { style: _, ...rest } = LOOK
    await $.theme.set(rest)
  }
}

// At every start, and again after /clear, which empties $.state
async function begin($: EngineInterface) {
  await open($)
  if ((await $.store.get('look')) !== 'off') await wear($, true)
  await saveLimits($, (await $.session.usage()).rateLimits)
  await muster($)
  await refreshRepo($)
}

// A tool's call waits on the person's permission, or no longer does
function permission($: EngineInterface, tool: string, isOpen: boolean) {
  aside($, ask($, `permission ${tool}`, isOpen))
}

// What a command that ended had to it
async function noteCommand($: EngineInterface, command: string, output: string, isError: boolean) {
  const outcome = readRun(command, output, isError)
  let isComeback = false
  if (outcome) {
    const name = (label: string) => label.split(/[: ]/)[0]
    const before = (await houseNow($)).facts.run
    isComeback = outcome.hasPassed && before !== null && !before.hasPassed && name(before.label) === name(outcome.label)
    await tell($, { run: outcome })
  }
  const done = isError ? null : gitWork(command, output)
  if (!outcome?.hasPassed && (done === null || Object.values(done).every(count => count === 0))) return
  await grow($, growth => ({
    ...growth,
    commits: growth.commits + (done?.commits ?? 0),
    merges: growth.merges + (done?.merges ?? 0),
    tags: growth.tags + (done?.tags ?? 0),
    pushes: growth.pushes + (done?.pushes ?? 0),
    greenRuns: growth.greenRuns + (outcome?.hasPassed ? 1 : 0),
    comebacks: growth.comebacks + (isComeback ? 1 : 0),
  }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'loft', description: 'Hide or show the house, or: hi, trophies, left, right, on, off' })
    aside($, begin($))
    $.clock.every(REDRAW_MINUTES * 60_000, () => aside($, houseNow($).then(held => (held.view === 'shown' && held.askedAt === null ? redraw($) : undefined))))

    return next(e)
  })

  on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, ($, e, next) => {
    aside($, begin($))

    return next(e)
  })

  on('command.run', { command: 'loft' }, async ($, e) => {
    const say = (words: string) => ({ text: `loft: ${words}`, isTextDisplayOnly: true }) as const
    const wish = wishOf(e.args)
    const hasRoom = roomFor(chat) > 0
    switch (wish) {
      case null:
        return { text: WISHES_TEXT, isTextDisplayOnly: true }
      case 'hi':
        await greet($)
        return say(hasRoom ? 'hi' : NO_ROOM)
      case 'trophies':
        return say(`${earned((await houseNow($)).growth).length} of ${TROPHIES.length} trophies`)
      case 'left':
      case 'right':
        await stand($, wish)
        return say(`the house is on the ${wish}`)
      case 'on':
      case 'off':
        await $.store.set('look', wish)
        await wear($, wish === 'on')
        return say(wish)
      default: {
        // Where there is no room for it, whoever asks is looking for it
        const isWanted = wish === '' ? !hasRoom || !isShown(await houseNow($)) : wish === 'show'
        await show($, isWanted)
        if (isWanted) return say(hasRoom ? 'shown' : NO_ROOM)
        return say('hidden, and back with another /loft')
      }
    }
  })

  on('session.append', { door: 'prompt' }, async ($, e, next) => {
    if (e.agentId === undefined && !e.message.isMeta && !NOT_TYPED.has(e.origin.kind)) {
      const now = await $.clock.now()
      await $.state.set({ ...sentAt, id: e.uuid }, now)
      aside($, grow($, growth => sent(growth, new Date(now))))
    }

    return next(e)
  })

  on('tool.call', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const answer = await next(e)
    if (answer.deny === undefined && e.run_in_background !== true) aside($, noteCommand($, e.command, answer.text ?? '', answer.isError === true))
    aside($, refreshRepo($))

    return answer
  })

  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const answer = await next(e)
    if (answer.deny === undefined && answer.isError !== true) {
      const path = 'file_path' in e ? e.file_path : 'notebook_path' in e ? e.notebook_path : ''
      aside($, grow($, growth => wrote(growth, String(path))))
      aside($, refreshRepo($))
    }

    return answer
  })

  // It stands and calls while a question, a plan or a permission waits on the person
  on('tool.call', { tool: ['AskUserQuestion', 'ExitPlanMode'] }, async ($, e, next) => {
    aside($, ask($, e.tool_use_id, true))
    try {
      return await next(e)
    } finally {
      aside($, ask($, e.tool_use_id, false))
    }
  })
  on('classic.PermissionRequest', ($, e, next) => {
    permission($, e.tool_name, true)

    return next(e)
  })
  on('tool.run', { tool: ['Bash', 'PowerShell', 'Edit', 'Write', 'NotebookEdit'] }, ($, e, next) => {
    permission($, e.tool, false)

    return next(e)
  })
  on('classic.PostToolUse', ($, e, next) => {
    permission($, e.tool_name, false)

    return next(e)
  })
  on('classic.PostToolUseFailure', ($, e, next) => {
    permission($, e.tool_name, false)

    return next(e)
  })
  on('classic.PermissionDenied', ($, e, next) => {
    permission($, e.tool_name, false)

    return next(e)
  })

  // An agent that starts moves into the house, and leaves it when it is done
  on('agent.spawn', async ($, e, next) => {
    const answer = await next(e)
    if (answer.agentId !== undefined) aside($, join($, answer.agentId, e.description || e.subagentType))

    return answer
  })
  on('classic.SubagentStop', ($, e, next) => {
    aside($, leave($, e.agent_id))

    return next(e)
  })

  on('turn.start', ($, e, next) => {
    // A turn that was stopped may have left its question open
    if (e.agentId === undefined) aside($, answered($).then(() => follow($)).then(() => muster($)))

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) aside($, Promise.all([answered($), muster($), refreshRepo($)]))

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await saveLimits($, e.rateLimits)

    return next(e)
  })

  // A click on the sign works its switch. Anywhere on the house it is a hello: the companion is small, and seldom still.
  on('ui.pointer', async ($, e, next) => {
    const held = await houseNow($)
    const place = roomFor(chat) > 0 && (await read($, isOn)) ? clickedOn(e, held.side) : null
    if (place === 'sign') await show($, !isShown(held))
    if (place === 'house' && held.view === 'shown' && held.askedAt === null) await greet($)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== 'pixel-loft' || (e.surface !== 'desktop' && e.surface !== 'mobile') || !(await read($, isOn))) return next(e)
    const { Svg } = $.ui.resolve(e)
    // A phone has no margin for a house
    const room = e.surface === 'desktop' ? roomFor(chat) : 0

    return <Svg source={backdropOf(await houseNow($), room, crowdedFrom(chat))} alt="A pixel house in the margin, a small creature that works, trains, plays and writes on its blackboard, and a sign with the plan's limits" isInteractive />
  })

  // How wide the words of the chat run
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.surface === 'desktop') noteWidth($, { words: e.viewport?.columns ?? e.props.bodyColumns })

    return next(e)
  })

  // The trophies stand in the conversation, under the command that asked for them
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.command !== 'loft' || wishOf(e.props.args) !== 'trophies' || !(await read($, isOn))) return next(e)
    const { Svg } = $.ui.resolve(e)
    const card = trophyCard((await houseNow($)).growth, PALETTE)
    const scale = Math.min(1, ((e.viewport?.columns ?? NARROW) * CELL) / card.width)

    return <Svg source={card.source} alt="Trophies" width={Math.floor(card.width * scale)} height={Math.floor(card.height * scale)} />
  })

  // Nothing is drawn beside the message box: this is where the app says how wide the chat's pane is. It says 0 while it
  // can't tell, as when a question is up.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface === 'desktop' && e.props.floatColumns > 0) noteWidth($, { pane: e.props.floatColumns })

    return next(e)
  })

  // Who speaks is told in a code comment over the message
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const theirs = await next(e)
    if (!theirs || e.surface !== 'desktop' || NOT_TYPED.has(e.props.origin.kind) || !(await read($, isOn))) return theirs
    // A prompt that waited its turn is drawn under its row's id with a word before it
    const { value: time } = await $.state.get({ ...sentAt, id: e.requestId.replace(/^\w+:/, '') })
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" rowGap={0.3}>
        <Box flexDirection="row" justifyContent="flex-end">
          <Text mono size="footnote" dir="ltr" color={PALETTE.comment} tabular>
            {time === undefined ? '// you' : `// you, ${clockTime(time)}`}
          </Text>
        </Box>
        {theirs}
      </Box>
    )
  })

  // Code in a reply opens as a file in an editor does: a tab over it, and its lines numbered. A reply in Hebrew stays
  // the app's own row, which reads from the right.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || !(await read($, isOn))) return next(e)
    const parts = e.props.isSummary ? null : splitReply(e.props.text)
    if (parts === null && !e.props.isFirstOfReply) return next(e)
    const { Box, Code, Markdown, Text } = $.ui.resolve(e)
    const speaker = e.props.isFirstOfReply && (
      <Text mono size="footnote" dir="ltr" color={PALETTE.comment}>
        {'// claude'}
      </Text>
    )
    if (parts === null) {
      const theirs = await next(e)
      if (!theirs) return theirs

      return (
        <Box flexDirection="column" rowGap={0.3}>
          {speaker}
          {theirs}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" rowGap={0.7}>
        {speaker}
        {parts.map(part => {
          if (part.kind === 'prose') return <Markdown text={part.text} />
          const language = languageOf(part.language)
          const lines = part.source.split('\n').length

          return (
            <Box flexDirection="column" alignSelf="flex-start" backgroundColor={PALETTE.surfaces[2]}>
              <Box flexDirection="row" alignItems="center" justifyContent="space-between" columnGap={3}>
                <Box flexDirection="column" backgroundColor={PALETTE.sheet}>
                  <Box height={0.1} backgroundColor={PALETTE.status} />
                  <Box flexDirection="row" alignItems="center" columnGap={1} paddingX={1.5} paddingY={0.25}>
                    <Text mono size="caption" weight="bold" color={PALETTE[language.ink]}>
                      {language.badge}
                    </Text>
                    <Text mono size="footnote" dir="ltr" color={PALETTE.text}>
                      {part.file ?? language.name}
                    </Text>
                  </Box>
                </Box>
                <Box paddingRight={1.5}>
                  <Text mono size="caption" dir="ltr" color={PALETTE.muted}>
                    {lines === 1 ? '1 line' : `${lines} lines`}
                  </Text>
                </Box>
              </Box>
              <Code source={part.source} language={part.language} startLine={1} />
            </Box>
          )
        })}
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const theirs = await next(e)
    if (!theirs || e.surface !== 'desktop' || !(await read($, isOn))) return theirs
    const mark = thinker()
    const { Box, Svg } = $.ui.resolve(e)
    // In a narrow chat there is no width to spare beside the words, so it stands over them
    const isNarrow = (e.viewport?.columns ?? NARROW) < NARROW

    return (
      <Box flexDirection={isNarrow ? 'column' : 'row'} alignItems={isNarrow ? 'flex-start' : 'center'} columnGap={1} rowGap={0.2}>
        <Box flexShrink={0}>
          <Svg source={mark.source} alt="Working" width={mark.width} height={mark.height} />
        </Box>
        {theirs}
      </Box>
    )
  })
}
