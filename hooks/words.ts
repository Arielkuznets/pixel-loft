import type { Facts, Limit } from '../types'

// From `git status --porcelain=v1 --branch`: how many commits wait to be pushed, and how many files to be committed
export function readGit(status: string): Pick<Facts, 'ahead' | 'changed'> {
  const lines = status.split('\n').filter(Boolean)
  return { ahead: Number(/^## .*\[ahead (\d+)/m.exec(status)?.[1] ?? 0), changed: lines.filter(line => !line.startsWith('## ')).length }
}

export function clockTime(milliseconds: number) {
  const date = new Date(milliseconds)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// The plan's limits, in words: a week's reset is days away, so its hour alone would mislead
export function limitTexts(limits: readonly Limit[]) {
  const read = (kind: string) => limits.find(limit => limit.kind === kind)
  const [hours, week] = [read('five_hour'), read('seven_day')]
  return {
    hours: hours && { percent: hours.percent, brief: `5h ${Math.round(hours.percent)}%`, text: `5h ${Math.round(hours.percent)}%${hours.resetsAt === null ? '' : `, resets ${clockTime(Date.parse(hours.resetsAt))}`}` },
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

// What `/loft <words>` asks for
const WISHES = ['', 'hide', 'show', 'hi', 'trophies', 'left', 'right', 'on', 'off'] as const
export type Wish = (typeof WISHES)[number]
export const WISHES_TEXT = '/loft: hide or show the house. Also: hi, trophies, left, right, on, off.'

export function wishOf(words: string): Wish | null {
  const word = words.trim().toLowerCase()
  return WISHES.find(wish => wish === word) ?? null
}
