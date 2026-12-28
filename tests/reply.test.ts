import { expect, test } from 'claude-code/testing'

import { languageOf, splitReply } from '../hooks/reply'

const CODE = '```cpp\nint a = 1;\nreturn a;\n```'

test('a reply comes apart into its words and its code', () => {
  expect(splitReply(`Before:\r\n\r\n${CODE}\n\nAfter`)).toEqual([
    { kind: 'prose', text: 'Before:' },
    { kind: 'code', language: 'cpp', file: null, source: 'int a = 1;\nreturn a;' },
    { kind: 'prose', text: 'After' },
  ])
})

test('a file name comes from the fence or from the first line', () => {
  const file = (reply: string) => splitReply(reply)?.flatMap(part => (part.kind === 'code' ? [part.file] : []))
  expect(file('```cpp title="src/parser.cpp"\nx\n```')).toEqual(['src/parser.cpp'])
  expect(file('```python:app/main.py\nx\n```')).toEqual(['app/main.py'])
  expect(file('```cpp\n// core/src/parser.cpp\nx\n```')).toEqual(['core/src/parser.cpp'])
  expect(file('```python\n# main.py\nx\n```')).toEqual(['main.py'])
  expect(file('```cpp\n// the mask: ones, then zeros.\nx\n```')).toEqual([null])
})

test('a longer fence holds a shorter one', () => {
  const parts = splitReply('````md\n```js\nx\n```\n````')
  expect(parts).toEqual([{ kind: 'code', language: 'md', file: null, source: '```js\nx\n```' }])
})

test('the app keeps what it draws better, or what would break apart', () => {
  for (const reply of [
    'words alone',
    `${CODE}\n\n\`\`\`powershell\ngit status\n\`\`\``,
    `${CODE}\n\n1. run\n   \`\`\`bash\n   ls\n   \`\`\``,
    `${CODE}\n\n\`\`\`mermaid\ngraph TD\n\`\`\``,
    '```\nout | put\n```',
    '```cpp\nstill open',
    `${CODE}\n\nsee [docs][1]\n\n[1]: https://example.com`,
    `${CODE}\n\nIt is in [parser.cpp](src/parser.cpp:12).`,
    `Run it from [the terminal](<#terminal/1>):\n\n${CODE}`,
    `${CODE}\n\n![the plot](out/plot.png)`,
    `${CODE}\n\n<details>more</details>`,
    `${CODE}\n${'x'.repeat(41_000)}`,
  ]) {
    expect(splitReply(reply)).toBeNull()
  }
})

test('links to the web and tags in code are drawn beside code as ever', () => {
  for (const words of ['See [the docs](https://example.com/a).', 'It is <https://example.com>.', 'Use `<div>`, or `[a](b)`.', 'So a < b, and c > d.']) {
    expect(splitReply(`${words}\n\n${CODE}`)?.map(part => part.kind)).toEqual(['prose', 'code'])
  }
})

test('Hebrew words stay in the row the app gives a direction, and Hebrew in the code alone does not matter', () => {
  expect(splitReply(`הנה הפונקציה:\n\n${CODE}`)).toBeNull()
  expect(splitReply(`${CODE}\n\nDone. זהו`)).toBeNull()
  expect(splitReply('```py\n# מסכה\nx\n```')).toHaveLength(1)
})

test('plain output and code in a list stay in the words', () => {
  const parts = splitReply(`${CODE}\n\n\`\`\`\n+--+\n\`\`\`\n\n- item\n  \`\`\`py\n  x\n  \`\`\``)
  expect(parts?.map(part => part.kind)).toEqual(['code', 'prose'])
  expect(parts?.[1]).toEqual({ kind: 'prose', text: '```\n+--+\n```\n\n- item\n  ```py\n  x\n  ```' })
})

test('a language is known by any of its names', () => {
  expect(languageOf('hpp').badge).toBe('C++')
  expect(languageOf('brainfuck').name).toBe('brainfuck')
})
