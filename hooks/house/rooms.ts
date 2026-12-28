// The rooms themselves, seen from the front with their far wall drawn in: a ceiling, two sides, and a floor whose lines
// run to one point. 0 is the ground at the front edge and up is less, as in `furniture.ts`.

const LEFT = 8
const RIGHT = 200
const MIDDLE = (LEFT + RIGHT) / 2
// How far in the far wall stands, from each side, the ceiling and the ground
export const DEPTH = { side: 20, top: 13, foot: 17 }

type Walls = {
  height: number
  wall: string
  sides: string
  ceiling: string
  floor: string
  // The floor's lines, and how many run inward and across
  seam: string
  boards: number
  rows: number
  // Light from the middle of the ceiling
  light: string
  glow: number
}

const shape = (points: readonly (readonly [number, number])[], color: string, extra = '') =>
  `<path d="M${points.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L')}z" fill="${color}"${extra}/>`
const box = (x: number, y: number, width: number, height: number, color: string, extra = '') => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"${extra}/>`

function shell({ height, wall, sides, ceiling, floor, seam, boards, rows, light, glow }: Walls) {
  const [far, farther, high, low] = [LEFT + DEPTH.side, RIGHT - DEPTH.side, DEPTH.top - height, -DEPTH.foot]
  const share = (farther - far) / (RIGHT - LEFT)
  let lines = ''
  for (let board = 1; board < boards; board += 1) {
    const x = LEFT + ((RIGHT - LEFT) * board) / boards
    lines += `M${x.toFixed(1)} 0L${(MIDDLE + (x - MIDDLE) * share).toFixed(1)} ${low}`
  }
  // Rows lie closer together the farther in they are
  for (let row = 1; row < rows; row += 1) {
    const depth = 1 - (1 - row / rows) ** 1.7
    lines += `M${(LEFT + DEPTH.side * depth).toFixed(1)} ${(low * depth).toFixed(1)}H${(RIGHT - DEPTH.side * depth).toFixed(1)}`
  }
  return (
    box(far, high, farther - far, low - high, wall) +
    shape([[LEFT, 0], [far, low], [far, high], [LEFT, -height]], sides) + shape([[RIGHT, 0], [farther, low], [farther, high], [RIGHT, -height]], sides) +
    shape([[LEFT, -height], [RIGHT, -height], [farther, high], [far, high]], ceiling) + shape([[LEFT, 0], [RIGHT, 0], [farther, low], [far, low]], floor) +
    `<path d="${lines}" stroke="${seam}" stroke-width=".8" fill="none"/>` +
    // A skirting along the walls, and the corners where they meet
    `<path d="M${LEFT} -3L${far} ${low - 2.5}H${farther}L${RIGHT} -3" stroke="${seam}" stroke-width="2.500" fill="none"/><path d="M${far} ${low}V${high}M${farther} ${low}V${high}M${far} ${high}H${farther}" stroke="#000" stroke-opacity=".35" fill="none"/>` +
    // Its light on the far wall and on the ground
    shape([[MIDDLE - 26, high], [MIDDLE + 26, high], [MIDDLE + 74, low], [MIDDLE - 74, low]], light, ` opacity="${glow}"`) + `<ellipse cx="${MIDDLE}" cy="${low / 2}" rx="78" ry="6.500" fill="${light}" opacity="${glow * 1.6}"/>`
  )
}

export const shadow = (x: number, width: number, y = -2) => `<ellipse cx="${x + width / 2}" cy="${y}" rx="${width / 2 + 4}" ry="3" fill="#000" opacity=".4"/>`

const TALL = 185
const LOW = 103
export const HEIGHTS = { roof: 0, board: TALL, games: LOW, servers: LOW, gym: LOW, study: LOW }

export const WALLS = {
  study:
    shell({ height: LOW, wall: '#43322a', sides: '#2c201a', ceiling: '#1f1713', floor: '#5f4330', seam: '#7a583f', boards: 11, rows: 1, light: '#ffd9a0', glow: 0.09 }) +
    // Panels of wood along the foot of the wall
    box(28, -46, 152, 1.5, '#7a583f') + [45, 65, 85, 105, 125, 145, 165].map(x => box(x, -44, 1, 26, '#2c201a')).join('') +
    shadow(92, 88) + '<ellipse cx="96" cy="-6" rx="42" ry="5" fill="#7a3f33"/><ellipse cx="96" cy="-6" rx="35" ry="3.600" fill="none" stroke="#c98d5e" stroke-opacity=".6"/>',
  servers:
    shell({ height: LOW, wall: '#26323c', sides: '#17202a', ceiling: '#10161b', floor: '#33404b', seam: '#4b5d6b', boards: 10, rows: 4, light: '#8fd0ff', glow: 0.08 }) +
    // Cold lamps in the ceiling, and a line of light along the wall
    '<path d="M52-99h36l-3 4H56zM120-99h36l-4 4h-29z" fill="#bfe4ff" opacity=".8"/>' + box(28, -22, 152, 1.5, '#6cb2eb', ' opacity=".55"') + [57, 104, 151].map(x => box(x, -90, 0.8, 70, '#17202a')).join('') + shadow(12, 64),
  gym:
    shell({ height: LOW, wall: '#383640', sides: '#24232a', ceiling: '#19181d', floor: '#33333c', seam: '#4c4c59', boards: 8, rows: 3, light: '#ffffff', glow: 0.05 }) +
    // A mirror, a stripe painted round the walls, and mats
    box(30, -84, 62, 50, '#3b4452') + '<path d="M38-34l22-50h9l-22 50zM66-34l22-50h4v5l-19 45z" fill="#fff" opacity=".07"/>' + box(30, -84, 62, 50, 'none', ' stroke="#5b6576"') +
    '<path d="M8-33L28-31H180L200-33" stroke="#d97757" stroke-width="2.500" stroke-opacity=".7" fill="none"/><path d="M90-1h92l-6-11H98z" fill="#1f4076" opacity=".75"/>' + shadow(14, 68, -3),
  games:
    shell({ height: LOW, wall: '#2e2850', sides: '#1c1833', ceiling: '#141125', floor: '#3b3063', seam: '#55468a', boards: 12, rows: 4, light: '#b28dff', glow: 0.09 }) +
    // Strips of colored light where the walls meet, and squares on the wall
    '<path d="M28-90H180" fill="none" stroke="#c792ea" stroke-width="2" stroke-opacity=".85"/><path d="M28-90V-17" fill="none" stroke="#6cb2eb" stroke-width="1.500" stroke-opacity=".7"/><path d="M180-90V-17" fill="none" stroke="#f0616d" stroke-width="1.500" stroke-opacity=".7"/>' +
    [[104, -66], [118, -58], [132, -70], [146, -60], [111, -46], [139, -44]].map(([x = 0, y = 0], index) => box(x, y, 9, 9, ['#3b3166', '#2f4a78', '#5a2f4f'][index % 3] ?? '')).join('') +
    '<ellipse cx="124" cy="-6" rx="46" ry="6" fill="#3f6da6" opacity=".45"/>' + shadow(20, 56) + shadow(164, 32, -1),
  board:
    shell({ height: TALL, wall: '#3a342e', sides: '#26211d', ceiling: '#1b1815', floor: '#5a4230', seam: '#74573f', boards: 11, rows: 1, light: '#fff1d0', glow: 0.07 }) +
    box(28, -38, 152, 1.5, '#74573f') + '<path d="M22-42V-3M186-42V-3" fill="none" stroke="#6b4a33" stroke-width="4"/><path d="M15-2h14M179-2h14" fill="none" stroke="#4a3323" stroke-width="3.500" stroke-linecap="round"/>' + shadow(18, 172, -3),
  roof:
    // The top of the house runs back to a rail
    shape([[LEFT, 0], [RIGHT, 0], [RIGHT - 10, -13], [LEFT + 10, -13]], '#2a2522') + [1, 2, 3, 4, 5, 6, 7].map(line => `<path d="M${LEFT + line * 24} 0L${(LEFT + 10 + line * 21.5).toFixed(1)}-13" fill="none" stroke="#3b3430"/>`).join('') +
    `<path d="M18-28H190M18-21H190" fill="none" stroke="#5c4a42" stroke-width="1.500"/>${[18, 47, 75, 104, 133, 161, 190].map(x => box(x - 1, -29, 2, 16, '#5c4a42')).join('')}` + shadow(66, 30, -3) + shadow(164, 24, -2),
}
