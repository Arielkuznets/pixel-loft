import { describe, expect, test } from 'claude-code/testing'

import { NO_GROWTH, asGrowth, earned, gitWork, sent, wrote } from '../hooks/growth'
import { sideFor } from '../hooks/loft'

const on = (growth: typeof NO_GROWTH, ...date: [number, number, number, number?]) => sent(growth, new Date(date[0], date[1], date[2], date[3] ?? 12))

describe('days of work', () => {
  test('count once each, and in a row', () => {
    let growth = on(NO_GROWTH, 2026, 11, 28)
    expect(growth).toMatchObject({ days: 1, streak: 1, lastDay: '2026-12-28' })
    growth = on(growth, 2026, 11, 28, 18)
    expect(growth.days).toBe(1)
    for (const day of [29, 30, 31]) growth = on(growth, 2026, 11, day)
    // Over the end of the year
    growth = on(growth, 2027, 0, 1)
    expect(growth).toMatchObject({ days: 5, streak: 5, longestStreak: 5 })
    // A day off starts it over, and the longest is kept
    growth = on(growth, 2027, 0, 3)
    expect(growth).toMatchObject({ days: 6, streak: 1, longestStreak: 5 })
  })

  test('know the night and the early morning', () => {
    expect(on(NO_GROWTH, 2026, 11, 28, 1).nights).toBe(1)
    expect(on(NO_GROWTH, 2026, 11, 28, 6).mornings).toBe(1)
    expect(on(NO_GROWTH, 2026, 11, 28, 9)).toMatchObject({ nights: 0, mornings: 0 })
  })
})

describe('gitWork', () => {
  const COMMIT = '[main 1a2b3c4] Add the parser\n 2 files changed, 30 insertions(+)\n'

  test('counts commits by what Git answered', () => {
    expect(gitWork('git add . && git commit -m "Add the parser"', COMMIT).commits).toBe(1)
    expect(gitWork('git commit -m a; git commit -m b', COMMIT + '[feature/x 9f8e7d6] b\n').commits).toBe(2)
    expect(gitWork('git commit -m root', '[main (root-commit) 1a2b3c4] root\n').commits).toBe(1)
    expect(gitWork('git commit -m nothing', 'nothing to commit, working tree clean\n').commits).toBe(0)
    expect(gitWork('cat log.txt', COMMIT).commits).toBe(0)
  })

  test('counts merges, tags and pushes', () => {
    expect(gitWork('git merge --no-ff feature/x', "Merge made by the 'ort' strategy.\n").merges).toBe(1)
    expect(gitWork('git merge dev', 'Already up to date.\n').merges).toBe(0)
    expect(gitWork('git tag v1.0.0', '').tags).toBe(1)
    expect(gitWork('git tag -a v1.0.0 -m "First"', '').tags).toBe(1)
    for (const command of ['git tag', 'git tag -l', 'git tag --list "v1*"', 'git tag -d v1', 'git log --decorate']) expect(gitWork(command, 'v1\n').tags).toBe(0)
    expect(gitWork('git push -u origin main', 'To github.com:a/b.git\n * [new branch]      main -> main\n').pushes).toBe(1)
    expect(gitWork('git push', 'Everything up-to-date\n').pushes).toBe(0)
    expect(gitWork('git push', ' ! [rejected]        main -> main (fetch first)\n').pushes).toBe(0)
  })
})

test('languages count once each, and settings and notes are none', () => {
  let growth = NO_GROWTH
  for (const path of ['src/a.cpp', 'b.hpp', 'C:\\p\\main.py', 'App.java', 'x.tsx', 'schema.SQL', 'notes.md', 'package.json', 'a.h', 'Makefile', 'x.unknown']) growth = wrote(growth, path)
  expect(growth.languages).toEqual(['C++', 'Python', 'Java', 'TypeScript', 'SQL'])
  expect(earned(growth)).toEqual(['languages'])
  expect(wrote(growth, 'b.cpp')).toBe(growth)
})

test('what an older version stored still counts, and what is broken does not', () => {
  expect(asGrowth(undefined)).toEqual(NO_GROWTH)
  expect(asGrowth('x')).toEqual(NO_GROWTH)
  expect(asGrowth({ days: 4, commits: 'many', languages: [1], more: 1 })).toEqual({ ...NO_GROWTH, days: 4 })
})

test('the house stands across from the sidebar', () => {
  expect(sideFor('he-IL')).toBe('left')
  expect(sideFor('ar')).toBe('left')
  expect(sideFor('en-US')).toBe('right')
  // Hessian is no Hebrew
  expect(sideFor('hes')).toBe('right')
})
