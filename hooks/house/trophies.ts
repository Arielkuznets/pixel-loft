import type { Growth } from '../../types'

// The shelf in the gym: a trophy for each thing the person has done, and its dark shape until then

const COLORS: Record<string, string> = {
  G: '#f2c14e', g: '#b8862f', S: '#d5dbe2', s: '#8f99a6', B: '#cd8a5a', R: '#f0616d', r: '#b8434f', N: '#7fc98a', n: '#4f9a5d', U: '#6cb2eb', u: '#3f7fb5', P: '#c792ea', p: '#8d5fb5', W: '#f4f1ea', O: '#ee8f6a', K: '#57504b',
}

const cup = (metal: string) =>
  ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '...XX...', '..XXXX..', '.KKKKKK.', '.KKKKKK.'].map(row => row.replace(/X/g, metal))

export type Trophy = { id: string; name: string; how: string; goal: number; count: (growth: Growth) => number; picture: readonly string[] }

// Eight across and ten down each, a letter for a color. The first eight stand on the upper shelf.
export const TROPHIES: readonly Trophy[] = [
  { id: 'commit', name: 'First commit', how: 'commit once', goal: 1, count: growth => growth.commits, picture: cup('B') },
  { id: 'commits', name: '25 commits', how: 'commit 25 times', goal: 25, count: growth => growth.commits, picture: cup('S') },
  { id: 'many-commits', name: '100 commits', how: 'commit 100 times', goal: 100, count: growth => growth.commits, picture: cup('G') },
  {
    id: 'merge', name: 'First merge', how: 'merge a branch', goal: 1, count: growth => growth.merges,
    picture: ['PP....PP', 'PP....PP', '.p....p.', '.pp..pp.', '..pppp..', '...pp...', '...pp...', '..PPPP..', '..PPPP..', '..PPPP..'],
  },
  {
    id: 'tag', name: 'First release', how: 'tag a version', goal: 1, count: growth => growth.tags,
    picture: ['sGGGG...', 'sGGGGGG.', 'sGGGGGGG', 'sGGGGGG.', 'sGGGG...', 's.......', 's.......', 's.......', 's.......', 'KKKK....'],
  },
  {
    id: 'push', name: 'First push', how: 'push to a remote', goal: 1, count: growth => growth.pushes,
    picture: ['...WW...', '..WWWW..', '..WUUW..', '..WUUW..', '..WWWW..', '.RWWWWR.', 'RRWWWWRR', 'R.WWWW.R', '...GG...', '...OO...'],
  },
  {
    id: 'green', name: 'First green run', how: 'pass a test or a build', goal: 1, count: growth => growth.greenRuns,
    picture: ['..NNNN..', '.NNNNNN.', 'NNNNNNWN', 'NNNNNWWN', 'NWNNWWNN', 'NWWWWNNN', 'NNWWNNNN', '.NNNNNN.', '..NNNN..', '..n..n..'],
  },
  {
    id: 'greens', name: '50 green runs', how: 'pass 50 of them', goal: 50, count: growth => growth.greenRuns,
    picture: ['GGGGGGGG', 'GnnnnnnG', 'GnnnnWnG', 'GnnnWWnG', 'GWnWWnnG', 'GWWWnnnG', 'GnWnnnnG', '.GnnnnG.', '..GnnG..', '...GG...'],
  },
  {
    id: 'comeback', name: 'Red to green', how: 'fix a run that failed', goal: 1, count: growth => growth.comebacks,
    picture: ['.r....r.', '..RRRR..', '.RRrrRR.', 'r.RrrR.r', 'rRRrrRRr', '..RrrR..', 'rRRrrRRr', 'r.RrrR.r', '..RrrR..', '...RR...'],
  },
  {
    id: 'streak', name: '7 days in a row', how: 'work 7 days in a row', goal: 7, count: growth => growth.longestStreak,
    picture: ['...O....', '...OO...', '..OOO...', '..OOOO.O', '.OOGOOOO', 'OOGGGOOO', 'OOGGGGOO', 'OGGWWGGO', '.GGWWGG.', '..GGGG..'],
  },
  {
    id: 'month', name: '30 days', how: 'work on 30 days', goal: 30, count: growth => growth.days,
    picture: ['.K....K.', 'RRRRRRRR', 'RRRRRRRR', 'WWWWWWWW', 'WsWsWsWW', 'WWWWWWWW', 'WsWsWsWW', 'WWWWWWWW', 'WsWsWWWW', 'WWWWWWWW'],
  },
  {
    id: 'owl', name: 'Night owl', how: 'work after midnight', goal: 1, count: growth => growth.nights,
    picture: ['u......u', 'uu.uu.uu', 'uuuuuuuu', 'uGGuuGGu', 'uGKuuKGu', 'uuuOOuuu', 'uUUuuUUu', 'uUUUUUUu', '.uUUUUu.', '..O..O..'],
  },
  {
    id: 'lark', name: 'Early bird', how: 'work before seven', goal: 1, count: growth => growth.mornings,
    picture: ['...GG...', 'G..GG..G', '.G....G.', '...GG...', '..GGGG..', '.GGGGGG.', '.GGGGGG.', 'OOOOOOOO', '........', '.OOOOOO.'],
  },
  {
    id: 'languages', name: 'Polyglot', how: 'write in 5 languages', goal: 5, count: growth => growth.languages.length,
    picture: ['..UUPP..', '.U....P.', '.U....P.', '.U.GG.P.', 'U..GG..P', 'U..GG..P', '.U.GG.P.', '.U....P.', '.U....P.', '..UUPP..'],
  },
  {
    id: 'crew', name: 'Crew of three', how: 'have 3 helpers at once', goal: 3, count: growth => growth.crew,
    picture: ['..OOOO..', '..KOOK..', '..OOOO..', '..O..O..', 'UUU..NNN', 'KUK..KNK', 'UUU..NNN', 'U.U..N.N', '........', 'KKKKKKKK'],
  },
  {
    id: 'friend', name: 'Good friends', how: 'click on it 50 times', goal: 50, count: growth => growth.clicks,
    picture: ['........', '.RR..RR.', 'RWRRRRRR', 'RWRRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...', '........'],
  },
]

// A picture as paths, one to a color, each run of squares drawn as one and joined to the same run under it
export function pixels(picture: readonly string[], x: number, y: number, size: number, flat?: string): string {
  const paths = new Map<string, string>()
  const taken = new Set<string>()
  const rows = flat === undefined ? picture : picture.map(row => row.replace(/[A-Za-z]/g, 'X'))
  rows.forEach((row, line) => {
    for (const run of row.matchAll(/([A-Za-z])\1*/g)) {
      const [letters] = run
      const letter = letters[0] ?? ''
      const isSame = (at: number) => rows[at]?.slice(run.index, run.index + letters.length) === letters && rows[at]?.[run.index - 1] !== letter && rows[at]?.[run.index + letters.length] !== letter
      if (taken.has(`${line} ${run.index}`)) continue
      let tall = 1
      while (isSame(line + tall)) {
        taken.add(`${line + tall} ${run.index}`)
        tall += 1
      }
      const color = flat ?? COLORS[letter] ?? '#fff'
      paths.set(color, `${paths.get(color) ?? ''}M${x + run.index * size} ${y + line * size}h${letters.length * size}v${tall * size}h-${letters.length * size}z`)
    }
  })
  return [...paths].map(([color, path]) => `<path d="${path}" fill="${color}"/>`).join('')
}

const SHELF = { left: 98, pitch: 10.5, each: 8, feet: [-72, -54] }

export function shelf(earned: readonly string[]): string {
  const boards = SHELF.feet.map(foot => `<path d="M96 ${foot}h86v2.500h-86z" fill="#7a5539"/><path d="M96 ${foot + 2.5}h86v1h-86z" fill="#4a3323"/>`).join('')
  return boards + TROPHIES.map(({ id, name, picture }, index) => {
    const [x, y] = [SHELF.left + (index % SHELF.each) * SHELF.pitch, (SHELF.feet[Math.floor(index / SHELF.each)] ?? 0) - 10]
    return `<g><title>${name}</title>${pixels(picture, x, y, 1, earned.includes(id) ? undefined : '#26252c')}</g>`
  }).join('')
}
