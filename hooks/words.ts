import type { ChangedFile, Limit, Repo } from '../types'
import type { IconName } from './draw'
import type { Palette } from './palette'

export const NO_REPO: Repo = { branch: null, ahead: 0, files: [], total: 0 }

const FILES_KEPT = 40

// From `git status --porcelain=v1 --branch` and `git diff HEAD --numstat`
export function readGit(status: string, numbers: string): Repo {
  const [head = '', ...lines] = status.split('\n').filter(Boolean)
  const counts = new Map(
    numbers.split('\n').map(line => {
      const [added, removed, path = ''] = line.split('\t')
      return [path, { added: Number(added) || 0, removed: Number(removed) || 0 }] as const
    }),
  )
  const files = lines.map((line): ChangedFile => {
    // A path with a space in it comes in quotes
    const path = line.slice(3).replace(/^"(.*)"$/, '$1')
    const status = line.startsWith('??') ? 'U' : line.slice(0, 2).trim().slice(0, 1)
    return { path, status, ...(counts.get(path) ?? { added: 0, removed: 0 }) }
  })
  return {
    branch: /^## (?:No commits yet on )?(.+?)(?:\.\.\.|$)/.exec(head)?.[1] ?? null,
    ahead: Number(/\[ahead (\d+)/.exec(head)?.[1] ?? 0),
    files: files.slice(0, FILES_KEPT),
    total: files.length,
  }
}

export function clockTime(milliseconds: number) {
  const date = new Date(milliseconds)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function duration(seconds: number) {
  const whole = Math.max(0, Math.round(seconds))
  const two = (value: number) => String(value).padStart(2, '0')
  const minutes = Math.floor(whole / 60)
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(whole % 60)}` : `${minutes}:${two(whole % 60)}`
}

// The plan's limits, in words: a week's reset is days away, so its hour alone would mislead
export function limitTexts(limits: readonly Limit[]) {
  const read = (kind: string) => limits.find(limit => limit.kind === kind)
  const [hours, week] = [read('five_hour'), read('seven_day')]
  return {
    hours: hours && { percent: hours.percent, text: `5h ${Math.round(hours.percent)}%${hours.resetsAt === null ? '' : `, resets ${clockTime(Date.parse(hours.resetsAt))}`}` },
    week: week && { percent: week.percent, text: `week ${Math.round(week.percent)}%` },
  }
}

const RUNNERS =
  /(?:^|[\n;&|(]\s*|\bnpx (?:--?\S+ )*|\s-m )(pytest|unittest|ctest|vitest|jest|cmake --build|make|ninja|g\+\+|gcc|clang\+\+|clang|javac|mvn|gradle|gradlew|tsc|(?:npm|pnpm|yarn)(?: run)? (?:test|build)|pio (?:test|run)|cargo (?:test|build)|go (?:test|build)|dotnet (?:test|build))(?=$|[\s;&|)])/

function lastCount(text: string, pattern: RegExp) {
  const count = [...text.matchAll(pattern)].at(-1)?.[1]
  return count === undefined ? null : Number(count)
}

// How a build or a test run went, or null for any other command and for a run whose end can't be told
export function readRun(command: string, output: string, isError: boolean): { label: string; hasPassed: boolean } | null {
  // What follows a heredoc is a file's text, not a command
  const line = command.split('<<')[0] ?? ''
  const found = RUNNERS.exec(line)
  if (!found?.[1]) return null
  const name = found[1].replace(/^cmake --build$/, 'cmake').replace(/^(\w+) run (test|build)$/, '$1 $2')
  const total = lastCount(output, /tests failed out of (\d+)/g)
  const failed = lastCount(output, /(\d+) (?:tests? )?(?:failed|failing|failures?)\b/gi) ?? lastCount(output, /failures?: (\d+)/gi)
  if (failed) return { label: `${name}: ${failed} failed`, hasPassed: false }
  if (isError) return { label: `${name} failed`, hasPassed: false }
  const passed = total ?? lastCount(output, /(\d+) (?:tests? )?(?:passed|passing)\b/gi)
  if (passed) return { label: `${name}: ${passed} passed`, hasPassed: true }
  // What runs after it hides how it ended
  const isMasked = /[;|\n]/.test(line.slice(found.index + found[0].length).replace(/2>&1/g, '').trim())
  return isMasked ? null : { label: name, hasPassed: true }
}

export function toolMark(tool: string, palette: Palette): { icon: IconName; color: string } {
  switch (tool) {
    case 'Bash':
    case 'PowerShell':
    case 'Monitor':
      return { icon: 'shell', color: palette.yellow }
    case 'Read':
      return { icon: 'file', color: palette.blue }
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return { icon: 'pencil', color: palette.purple }
    case 'Grep':
    case 'Glob':
    case 'ToolSearch':
      return { icon: 'search', color: palette.cyan }
    case 'WebSearch':
    case 'WebFetch':
      return { icon: 'globe', color: palette.green }
    case 'Agent':
    case 'Workflow':
    case 'Skill':
      return { icon: 'robot', color: palette.orange }
  }
  return /browser|chrome/i.test(tool) ? { icon: 'globe', color: palette.green } : { icon: 'plug', color: palette.soft }
}

// What `/loft <words>` asks for
const WISHES = ['', 'hide', 'show', 'hi', 'trophies', 'left', 'right', 'on', 'off'] as const
export type Wish = (typeof WISHES)[number]
export const WISHES_TEXT = '/loft: hide or show the house. Also: hi, trophies, left, right, on, off.'

export function wishOf(words: string): Wish | null {
  const word = words.trim().toLowerCase()
  return WISHES.find(wish => wish === word) ?? null
}
