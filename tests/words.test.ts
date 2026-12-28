import { describe, expect, test } from 'claude-code/testing'

import { clip } from '../hooks/draw'
import { COLOR_PROBLEMS, PALETTE } from '../hooks/palette'
import { limitTexts, readGit, readRun, wishOf } from '../hooks/words'

const LIMITS = [
  { kind: 'five_hour', percent: 86, resetsAt: '2026-12-28T15:40:00Z' },
  { kind: 'seven_day', percent: 12, resetsAt: '2027-01-02T10:00:00Z' },
  { kind: 'some_new_limit', percent: 1, resetsAt: null },
]

test('the app will paint the colors', () => {
  expect(COLOR_PROBLEMS.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
})

function luminance(color: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map(at => {
    const share = Number.parseInt(color.slice(at, at + 2), 16) / 255
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(one: string, other: string) {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

test('what stands on the page stands out from it', () => {
  const { surfaces, text, muted, bubble, accent, blue, green, yellow, red, purple, comment, sheet, bubbleInk } = PALETTE
  const [, page, , box] = surfaces
  expect(contrast(text, page)).toBeGreaterThan(13)
  expect(contrast(muted, page)).toBeGreaterThan(7)
  expect(contrast(bubble, page)).toBeGreaterThan(1.8)
  expect(contrast(bubbleInk, bubble)).toBeGreaterThan(6)
  expect(contrast(box, page)).toBeGreaterThan(1.4)
  for (const ink of [accent, blue, green, yellow, red, purple, comment]) {
    expect(contrast(ink, page)).toBeGreaterThan(6.5)
    expect(contrast(ink, sheet)).toBeGreaterThan(4.5)
  }
  expect(contrast(text, sheet)).toBeGreaterThan(9)
})

test('readGit counts what waits to be pushed and to be committed', () => {
  expect(readGit('## feature/search...origin/feature/search [ahead 2, behind 1]\n M src/a.cpp\n?? b.ts\nD  old.py\n M "a name with spaces.md"\n')).toEqual({ ahead: 2, changed: 4 })
  expect(readGit('## main...origin/main [behind 3]\n')).toEqual({ ahead: 0, changed: 0 })
  expect(readGit('## No commits yet on main\n?? a\n')).toEqual({ ahead: 0, changed: 1 })
  // Outside of a repository Git says nothing
  expect(readGit('')).toEqual({ ahead: 0, changed: 0 })
})

describe('readRun', () => {
  test('counts what a test run reports', () => {
    expect(readRun('cd build && ctest --output-on-failure', '100% tests passed, 0 tests failed out of 12', false)).toEqual({ label: 'ctest: 12 passed', hasPassed: true })
    expect(readRun('pytest -q | tail -3', '2 failed, 19 passed in 0.4s', false)).toEqual({ label: 'pytest: 2 failed', hasPassed: false })
    expect(readRun('python -m pytest', '21 passed in 0.4s', false)).toEqual({ label: 'pytest: 21 passed', hasPassed: true })
    expect(readRun('mvn test', 'Tests run: 9, Failures: 3, Errors: 0', true)).toEqual({ label: 'mvn: 3 failed', hasPassed: false })
  })

  test('goes by the exit code where nothing is counted, and only where it can be seen', () => {
    expect(readRun('cmake --build build 2>&1', '[100%] Built target cii', false)).toEqual({ label: 'cmake', hasPassed: true })
    expect(readRun('g++ -o a a.cpp', 'a.cpp:3: error', true)).toEqual({ label: 'g++ failed', hasPassed: false })
    expect(readRun('npm run build', '', false)).toEqual({ label: 'npm build', hasPassed: true })
    expect(readRun('make | tail -5', 'done', false)).toBeNull()
    expect(readRun('make; echo ok', 'ok', false)).toBeNull()
  })

  test('leaves every other command alone', () => {
    expect(readRun('git status', '3 failed', false)).toBeNull()
    expect(readRun('cat Makefile', '', false)).toBeNull()
    expect(readRun("git commit -F - <<'EOF'\nmake the box wider\nEOF", '', false)).toBeNull()
  })
})

test('the limits say when they reset, and one that is not known is skipped', () => {
  const { hours, week } = limitTexts(LIMITS)
  expect(hours?.text).toMatch(/^5h 86%, resets \d\d:40$/)
  expect(hours?.brief).toBe('5h 86%')
  expect(week?.text).toBe('week 12%')
  expect(limitTexts([])).toEqual({ hours: undefined, week: undefined })
})

test('/loft knows its words, and a wrong one', () => {
  expect(wishOf('')).toBe('')
  expect(wishOf(' Hide ')).toBe('hide')
  expect(wishOf('trophies')).toBe('trophies')
  expect(wishOf('pink')).toBeNull()
})

test('a name that is too long is cut', () => {
  expect(clip('abcdef', 4)).toBe('abc…')
  expect(clip('abcd', 4)).toBe('abcd')
})
