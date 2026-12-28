export type Limit = { kind: string; percent: number; resetsAt: string | null }

export type Run = { label: string; hasPassed: boolean }

// What the sign under the house says: how much of the plan is used, how the last test run went, and what waits in Git
export type Facts = { limits: Limit[]; run: Run | null; ahead: number; changed: number }

// One agent at work: `post` is the floor it has, and `doneAt` the moment it finished
export type Helper = { id: string; task: string; post: number; since: number; doneAt: number | null }

// Counts of the person's work, kept across sessions
export type Growth = {
  days: number
  // Such as 2026-12-28, by the person's clock
  lastDay: string
  streak: number
  longestStreak: number
  commits: number
  merges: number
  tags: number
  pushes: number
  greenRuns: number
  comebacks: number
  nights: number
  mornings: number
  // The most helpers there were at once
  crew: number
  clicks: number
  languages: string[]
}

// All that the picture is drawn from. Times are in milliseconds of the clock.
export type House = {
  // The moment it was last drawn for, and how long its round has stood and waited until then
  at: number
  behind: number
  // Since when something waits on the person's answer
  askedAt: number | null
  view: 'coming' | 'shown' | 'leaving' | 'hidden'
  viewAt: number
  side: 'left' | 'right'
  said: { words: string; at: number } | null
  helpers: Helper[]
  growth: Growth
  facts: Facts
}

declare module 'claude-code' {
  interface PluginState {
    'pixel-loft': {
      isOn: boolean
      house: House
      sentAt: StateFamily<number>
    }
  }
}
