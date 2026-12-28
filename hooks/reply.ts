type Ink = 'blue' | 'cyan' | 'green' | 'yellow' | 'orange' | 'red' | 'purple' | 'muted'
type Language = { name: string; badge: string; ink: Ink }

const LANGUAGES: [words: string, name: string, badge: string, ink: Ink][] = [
  ['cpp c++ cc cxx hpp hh hxx', 'C++', 'C++', 'blue'],
  ['c h', 'C', 'C', 'blue'],
  ['cs csharp c#', 'C#', 'C#', 'green'],
  ['ino arduino', 'Arduino', 'INO', 'cyan'],
  ['py python python3', 'Python', 'PY', 'yellow'],
  ['java', 'Java', 'J', 'red'],
  ['kt kts kotlin', 'Kotlin', 'KT', 'purple'],
  ['js mjs cjs javascript jsx', 'JavaScript', 'JS', 'yellow'],
  ['ts mts cts typescript tsx', 'TypeScript', 'TS', 'blue'],
  ['go golang', 'Go', 'GO', 'cyan'],
  ['rs rust', 'Rust', 'RS', 'orange'],
  ['sql', 'SQL', 'SQL', 'purple'],
  ['json jsonc json5', 'JSON', '{}', 'yellow'],
  ['html htm xml', 'HTML', '<>', 'orange'],
  ['css scss', 'CSS', '#', 'blue'],
  ['yml yaml', 'YAML', 'YML', 'red'],
  ['toml ini cfg conf env', 'Config', 'CFG', 'muted'],
  ['cmake', 'CMake', 'CM', 'green'],
  ['asm s nasm', 'Assembly', 'ASM', 'red'],
  ['diff patch', 'Diff', '±', 'green'],
  ['md markdown', 'Markdown', 'MD', 'cyan'],
  ['ps1 sh bat', 'Script', '>_', 'green'],
]
const BY_WORD = new Map<string, Language>(LANGUAGES.flatMap(([words, name, badge, ink]) => words.split(' ').map(word => [word, { name, badge, ink }] as const)))

// The app gives these more than a frame, such as a Run button or a drawing, so a reply that holds one stays its own
const LEFT_TO_THE_APP = new Set('bash sh shell zsh fish console shellsession terminal powershell ps1 pwsh ps cmd bat batch mermaid math latex tex katex svg'.split(' '))
// These hold output and sketches, where line numbers say nothing
const PLAIN = new Set(['', 'text', 'txt', 'plaintext', 'plain', 'output', 'log', 'tree'])

export function languageOf(word: string): Language {
  return BY_WORD.get(word.toLowerCase()) ?? { name: word || 'Text', badge: '≡', ink: 'muted' }
}

export type Part = { kind: 'prose'; text: string } | { kind: 'code'; language: string; file: string | null; source: string }

const RIGHT_TO_LEFT = /[\u0590-\u08ff]/
// A link to a file of the project opens in the app's own row, and is bare words in a mod's. The app draws pictures too,
// and hides some tags.
const NEEDS_THE_APP = /!\[|\]\((?!\s*<?(?:https?|file):)|<\/?[a-z][\w-]*[\s/>]/i
const INLINE_CODE = /`[^`\n]*`/g

const FILE = String.raw`[\p{L}\p{N}_.\-/\\]+\.\p{L}[\p{L}\p{N}]{0,9}`
const FILE_COMMENT = new RegExp(String.raw`^\s*(?://|#|--|;|/\*|<!--)\s*(${FILE})\s*(?:\*/|-->)?\s*$`, 'u')
const FILE_WORD = new RegExp(String.raw`(?:^|[\s"'=:])(${FILE})(?=$|[\s"'])`, 'u')

function codePart(info: string, source: string): Part {
  const [, word = '', rest = ''] = /^([^\s:{]*)(.*)$/.exec(info) ?? []
  const file = FILE_WORD.exec(rest)?.[1] ?? FILE_COMMENT.exec(source.split('\n', 1)[0] ?? '')?.[1] ?? null
  return { kind: 'code', language: word.toLowerCase(), file, source }
}

// A reply as its prose and its code. null where the app's own drawing is the better one.
export function splitReply(reply: string): Part[] | null {
  const text = reply.replace(/\r\n?/g, '\n')
  // The engine takes no other control character, and a link named at the end of a reply would lose its address
  if (text.length > 40_000 || /[\x00-\x08\x0b-\x1f\x7f]/.test(text) || /^ {0,3}\[[^\]]+\]:\s/m.test(text)) return null

  const parts: Part[] = []
  let prose: string[] = []
  let fence: { mark: string; info: string; lines: string[] } | null = null
  const endProse = () => {
    const words = prose.join('\n').trim()
    if (words) parts.push({ kind: 'prose', text: words })
    prose = []
  }
  for (const line of text.split('\n')) {
    if (fence) {
      const isEnd = new RegExp(`^ {0,3}\\${fence.mark[0]}{${fence.mark.length},}\\s*$`).test(line)
      if (!isEnd) {
        fence.lines.push(line)
      } else if (PLAIN.has(fence.info.split(/[\s:{]/)[0]?.toLowerCase() ?? '')) {
        prose.push(fence.mark + fence.info, ...fence.lines, line)
        fence = null
      } else {
        endProse()
        parts.push(codePart(fence.info, fence.lines.join('\n')))
        fence = null
      }
      continue
    }
    const [, indent = '', mark, info = ''] = /^([ \t>]*(?:[-*+] |\d+[.)] )?[ \t]*)(`{3,}|~{3,})\s*([^`]*)$/.exec(line) ?? []
    if (mark && LEFT_TO_THE_APP.has(info.split(/[\s:{]/)[0]?.toLowerCase() ?? '')) return null
    // Code inside a list or a quote belongs to it, and stays there
    if (mark && indent === '') fence = { mark, info: info.trim(), lines: [] }
    else prose.push(line)
  }
  if (fence) return null
  endProse()
  // The app gives each paragraph of its own row a direction, and a mod's text gets none: Hebrew would read from the left
  if (parts.some(part => part.kind === 'prose' && (RIGHT_TO_LEFT.test(part.text) || NEEDS_THE_APP.test(part.text.replace(INLINE_CODE, ''))))) return null
  return parts.some(part => part.kind === 'code') ? parts : null
}
