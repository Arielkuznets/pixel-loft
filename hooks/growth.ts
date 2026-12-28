import type { Growth } from '../types'
import { TROPHIES } from './house/trophies'
import { languageOf } from './reply'

// What the house has to show for the person's work: counts kept on their own computer, across sessions

export const NO_GROWTH: Growth = {
  days: 0, lastDay: '', streak: 0, longestStreak: 0, commits: 0, merges: 0, tags: 0, pushes: 0, greenRuns: 0, comebacks: 0, nights: 0, mornings: 0, crew: 0, clicks: 0, languages: [],
}

// What was stored, with all a version of the mod that stored it had no count for
export function asGrowth(stored: unknown): Growth {
  if (typeof stored !== 'object' || stored === null) return NO_GROWTH
  const held = stored as Partial<Record<keyof Growth, unknown>>
  const known = Object.entries(NO_GROWTH).map(([key, empty]) => {
    const value = held[key as keyof Growth]
    const isSame = Array.isArray(empty) ? Array.isArray(value) && value.every(word => typeof word === 'string') : typeof value === typeof empty
    return [key, isSame ? value : empty]
  })
  return Object.fromEntries(known) as Growth
}

const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// A prompt was sent: the first of a day makes it a day of work
export function sent(growth: Growth, date: Date): Growth {
  const hour = date.getHours()
  const next = { ...growth, nights: growth.nights + (hour < 5 ? 1 : 0), mornings: growth.mornings + (hour >= 5 && hour < 7 ? 1 : 0) }
  const today = dayOf(date)
  if (growth.lastDay === today) return next
  const yesterday = dayOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1))
  const streak = growth.lastDay === yesterday ? growth.streak + 1 : 1
  return { ...next, days: growth.days + 1, lastDay: today, streak, longestStreak: Math.max(growth.longestStreak, streak) }
}

const COMMIT = /^\[[^\]\n]+ [0-9a-f]{7,40}\] /gm
const TAG = /\bgit\s+(?:-\S+\s+)*tag\s+(?!-[dlnv]\b|--(?:list|delete|verify|contains|merged|points-at|sort)\b)\S/

// What a command that ran well did in Git, by its own words and those Git answered with
export function gitWork(command: string, output: string): Pick<Growth, 'commits' | 'merges' | 'tags' | 'pushes'> {
  const isAbout = (word: string) => new RegExp(`\\bgit\\b[^\\n;&|]*\\s${word}\\b`).test(command)
  return {
    commits: isAbout('commit') ? [...output.matchAll(COMMIT)].length : 0,
    merges: isAbout('merge') ? [...output.matchAll(/^Merge made by /gm)].length : 0,
    tags: TAG.test(command) ? 1 : 0,
    pushes: isAbout('push') && / -> /.test(output) && !/\[rejected\]|\[remote rejected\]/.test(output) ? 1 : 0,
  }
}

// Settings and notes are no language, and a header may belong to C or to C++
const NO_LANGUAGE = new Set(['Text', 'JSON', 'YAML', 'Config', 'Markdown', 'Diff', 'Script'])
export function wrote(growth: Growth, path: string): Growth {
  const ending = /\.([a-z\d]+)$/i.exec(path)?.[1]?.toLowerCase() ?? ''
  const { name, badge } = languageOf(ending)
  if (badge === '≡' || ending === 'h' || NO_LANGUAGE.has(name) || growth.languages.includes(name)) return growth
  return { ...growth, languages: [...growth.languages, name] }
}

export const earned = (growth: Growth) => TROPHIES.filter(({ goal, count }) => count(growth) >= goal).map(({ id }) => id)
