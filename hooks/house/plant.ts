// The plant on the roof. It grows with the days the person has worked, and its pot has their number.

// How many days bring it to each stage: a sprout first, and at last a tree with oranges
const STAGES = [1, 2, 4, 7, 14, 30, 60, 100]
export const stageOf = (days: number) => STAGES.filter(from => days >= from).length

const MIDDLE = 176
const SOIL = -15
const [DARK, GREEN, LIGHT, BARK] = ['#4f7d5c', '#5f9670', '#7db58b', '#7a5539']

const box = (x: number, y: number, width: number, height: number, color: string) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"/>`

const pair = (y: number, width: number) => box(MIDDLE - width, y, width, 3, GREEN) + box(MIDDLE, y - 1.5, width, 3, LIGHT)
const stem = (height: number, leaves: readonly (readonly [number, number])[]) => box(MIDDLE - 0.75, SOIL - height, 1.5, height, DARK) + leaves.map(([y, width]) => pair(SOIL - y, width)).join('')

// Rows of leaves around a trunk, lit from above on the left
function tree(trunk: readonly [width: number, height: number], rows: readonly number[]) {
  const [width, height] = trunk
  const foot = SOIL - height + 4
  return (
    box(MIDDLE - width / 2, SOIL - height, width, height, BARK) +
    rows.map((row, index) => box(MIDDLE - row / 2, foot - (index + 1) * 6, row, 6.2, index === 0 ? DARK : GREEN) + (index > 0 ? box(MIDDLE - row / 2 + 2, foot - (index + 1) * 6 + 1, row * 0.4, 3, LIGHT) : '')).join('')
  )
}

const dots = (places: readonly (readonly [number, number])[], size: number, color: string) =>
  `<path d="${places.map(([x, y]) => `M${MIDDLE + x} ${SOIL - y}h${size}v${size}h-${size}z`).join('')}" fill="${color}"/>`
const FRUIT = [[-16, 30], [-6, 40], [6, 32], [14, 42], [-12, 50], [2, 54], [12, 26], [-2, 24]] as const

const DRAWN = [
  '',
  stem(6, [[8, 5]]),
  stem(12, [[7, 5], [14, 5]]),
  stem(18, [[7, 6], [13, 7], [20, 5]]),
  stem(12, []) + tree([2, 12], [14, 20, 16, 8]) + dots([[3, 27]], 3, '#ee8f6a'),
  tree([3, 18], [18, 26, 24, 14]),
  tree([4, 20], [22, 34, 34, 26, 14]),
  tree([5, 22], [26, 40, 44, 38, 24, 12]) + dots(FRUIT, 3, '#fbe3ea'),
  tree([5, 22], [26, 40, 44, 38, 24, 12]) + dots(FRUIT, 4, '#f39a4a'),
]

export function plant(days: number): string {
  return (
    `<g class="sway" style="transform-origin:${MIDDLE}px ${SOIL}px">${DRAWN[stageOf(days)] ?? ''}</g>` +
    box(165, -12, 22, 12, '#8c4a35') + box(163, -15.5, 26, 4, '#a85b41') + box(165, -16, 22, 1, '#3a2a20') +
    (days > 0 ? `<text class="n" x="${MIDDLE}" y="-3" text-anchor="middle">${days}</text>` : '')
  )
}

export const PLANT_MOTION = '.sway{animation:sway 8s steps(4) infinite}@keyframes sway{0%,100%{transform:rotate(-.8deg)}50%{transform:rotate(1deg)}}'
