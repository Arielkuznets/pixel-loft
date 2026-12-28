import type { Palette } from '../palette'
import { BOARD, FLOORS, LIFT, type Room } from './motion'
import { HEIGHTS, WALLS } from './rooms'
import { SLATE } from './writing'

// What stands in the house, drawn as flat as the companion is. Rooms run from 8 to 200 across, with a lift beside them;
// in each, 0 is its ground and up is less.

const box = (x: number, y: number, width: number, height: number, color: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"${extra}/>`
const later = (name: string, seconds: number) => ` class="${name}" style="animation-delay:-${seconds.toFixed(1)}s"`

const WOOD = '#7a5539'
const DARK_WOOD = '#5a3d29'
const STEEL = '#9aa0aa'
const ORANGE = '#d97757'

const SPINES = ['#8a3b47', '#3f6da6', '#4f7d5c', '#a5803f', '#66548a']
const shelf = (foot: number, seed: number) =>
  Array.from({ length: 9 }, (_, index) => {
    const height = 12 + ((index * 2 + seed) % 4) * 1.5
    return (index + seed) % 7 === 6 ? '' : box(15 + index * 4.2, foot - height, 3.3, height, SPINES[(index * 2 + seed) % SPINES.length] ?? '')
  }).join('') + box(12, foot, 44, 2.5, WOOD)
const CODE = [[131, 20, '#c586c0'], [136, 30, '#9cdcfe'], [136, 18, '#ce9178'], [141, 26, '#4ec9b0'], [131, 12, '#dcdcaa']] as const
const STUDY =
  `<g transform="translate(17 -2)">${shelf(-70, 1)}${shelf(-46, 3)}${shelf(-22, 5)}</g>` +
  box(91, -103, 2, 20, '#48484c') + box(82, -83, 20, 5, ORANGE) + '<path d="M84-78h16l16 78H68z" fill="#ffd9a0" opacity=".07"/>' +
  box(124, -92, 62, 42, '#1e1e1e', ' stroke="#4a4a4a"') +
  CODE.map(([x, width, color], line) => box(x, -86 + line * 7, width, 3, color, ` class="code${line}" style="transform-origin:${x}px 0"`)).join('') +
  // Its chair, high enough for it to reach the desk
  box(61, -52, 6, 38, '#2b3a55') + box(61, -17, 54, 5, '#34466a') + box(86, -12, 5, 8, '#48484c') + box(72, -4, 33, 3, '#48484c') + [71, 86, 101].map(x => box(x, -2, 5, 2, '#2a2a2d')).join('') +
  box(120, -26, 64, 4, WOOD) + box(124, -22, 4, 22, DARK_WOOD) + box(176, -22, 4, 22, DARK_WOOD) + box(150, -22, 26, 9, DARK_WOOD) + box(161, -18.5, 4, 2, STEEL) +
  box(128, -29, 20, 3, STEEL) + box(148, -46, 3, 20, STEEL) + box(147, -44, 1, 15, '#8fd0ff') +
  box(164, -35, 8, 9, '#efe8d6') + box(172, -33, 2.5, 4.5, '#efe8d6') + [166, 169].map((x, index) => box(x, -44, 1.5, 6, '#fff', `${later('steam', index * 1.6)} opacity=".2"`)).join('') +
  box(187, -12, 11, 12, '#8c4a35') + box(191, -28, 3, 16, '#4f7d5c') + box(186, -26, 5, 5, '#5f9670') + box(194, -32, 5, 5, '#5f9670') + box(187, -36, 5, 5, '#4f7d5c')

// Lamps that blink together are one drawing
const rack = (x: number, rows: readonly number[]) =>
  box(x, -76, 30, 76, '#26292e') + rows.map(row => box(x + 3, -72 + row * 10, 24, 7, '#0f1113') + box(x + 5, -70 + row * 10, 9, 3, '#3a3f46') + box(x + 17, -70 + row * 10, 3, 3, '#7fc98a')).join('')
const ROWS = [0, 1, 2, 3, 4, 5, 6]
const LAMPS = [0, 1, 2]
  .map(turn => `<path${later('led', turn * 0.7)} d="${[34, 68].flatMap((x, side) => ROWS.filter(row => (row + side) % 3 === turn).map(row => `M${x} ${-70 + row * 10}h3v3h-3z`)).join('')}" fill="#e2c08d"/>`)
  .join('')
const NODES = [[100, -70, '10.0.0.1'], [128, -84, ''], [128, -58, ''], [158, -76, '10.0.1.0/24'], [182, -62, ''], [166, -46, '10.0.2.0/24']] as const
const WIRES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5]] as const
const SERVERS =
  '<path d="M8-98h192M8-95h192" fill="none" stroke="#3a3a3d" stroke-width="1.500"/><path d="M20-95v19M27-95v19M56-95v19" fill="none" stroke="#3f6da6" stroke-width="1.500"/><path d="M34-95v19M63-95v19" fill="none" stroke="#d97757" stroke-width="1.500"/>' +
  rack(12, ROWS) + rack(46, ROWS) + LAMPS +
  box(48, -23, 26, 9, '#ff5a4a', ' class="fault"') + box(63, -20, 3, 3, '#fff', ' class="fault"') + box(68, -20, 3, 3, '#fff', ' class="fault"') +
  `<g class="well" visibility="hidden">${box(48, -23, 26, 9, '#7fc98a')}<path d="M57-19l3 3 6-6" stroke="#0f1113" stroke-width="2" fill="none"/></g>` +
  `<path d="${WIRES.map(([from, to]) => `M${NODES[from][0]} ${NODES[from][1]}L${NODES[to][0]} ${NODES[to][1]}`).join('')}" stroke="#3d6f8f" fill="none"/>` +
  NODES.map(([x, y, name], index) => box(x - 3, y - 3, 6, 6, index === 0 ? ORANGE : '#6cb2eb') + (name ? `<text class="t" x="${x}" y="${y + (index === 3 ? -7 : 12)}" text-anchor="middle">${name}</text>` : '')).join('') +
  WIRES.map(([from, to], index) => box(NODES[from][0] - 1, NODES[from][1] - 1, 2.5, 2.5, '#fff', ` class="packet" style="--x:${NODES[to][0] - NODES[from][0]}px;--y:${NODES[to][1] - NODES[from][1]}px;animation-delay:-${(index * 0.6).toFixed(1)}s"`)).join('') +
  box(168, -26, 26, 26, '#26292e') + [0, 1, 2, 3].map(bar => box(172 + bar * 5, -20, 3.5, 14, '#7fc98a', bar === 3 ? later('led', 0) : '')).join('')

const BELT = Array.from({ length: 7 }, (_, index) => `M${14 + index * 10}-4h5v1.500h-5z`).join('')
const GYM =
  // The treadmill's belt stands still until it is run on
  box(14, -4, 68, 4, '#2d3340') + `<path d="${BELT}" fill="#5b6576"/><g class="tread" visibility="hidden">${box(14, -4, 66, 2, '#2d3340')}<g clip-path="url(#belt)"><path class="belt" d="${BELT}M94-4h5v1.500h-5z" fill="#5b6576"/></g></g>` +
  box(80, -44, 3, 44, '#4a5568') + box(74, -48, 12, 7, '#2d3340') + box(76, -46, 8, 3, '#7fc98a', later('led', 1)) + box(68, -34, 13, 2, '#4a5568') +
  `<g class="down">${box(64, -10, 88, 3, '#b9bcc4')}${box(60, -18, 6, 18, '#4a5568')}${box(67, -16, 4, 14, '#6b7688')}${box(150, -18, 6, 18, '#4a5568')}${box(145, -16, 4, 14, '#6b7688')}</g>` +
  // The bag on its chain, and the flash of a blow where it lands
  `<g class="bag" style="transform-origin:189px -103px">${box(188, -103, 2, 32, '#8a8f99')}${box(185, -72, 8, 3, '#5b6576')}${box(180, -69, 18, 54, '#8a3b47')}${box(180, -69, 4, 54, '#a34a57')}${box(180, -60, 18, 3, '#e2c08d')}${box(180, -26, 18, 3, '#e2c08d')}</g>` +
  '<path class="spark" d="M178-36l3 5 6-2-3 5 5 4-6 1 0 6-5-4-5 4 1-6-6-1 5-4-3-5 5 2z" transform="translate(5 9)" fill="#fff3c4" visibility="hidden"/>'

const GAMES =
  box(12, -80, 72, 46, '#2a2a2d') + box(15, -77, 66, 40, '#101a33') +
  `<g clip-path="url(#screen)">${box(15, -46, 66, 9, '#2f5f56')}${box(24, -72, 12, 3, '#3f6da6')}${box(52, -68, 16, 3, '#3f6da6')}<g class="jump">${box(26, -54, 10, 6, ORANGE)}${box(27, -48, 2, 2, ORANGE)}${box(33, -48, 2, 2, ORANGE)}${box(28, -52, 1.5, 2, '#000')}${box(32.5, -52, 1.5, 2, '#000')}</g>${box(82, -54, 6, 8, '#7fc98a', ' class="block"')}</g>` +
  '<text class="t" x="70" y="-69" text-anchor="middle">1UP</text>' + box(44, -34, 8, 22, '#2a2a2d') + box(18, -14, 60, 3, WOOD) + box(22, -11, 4, 11, DARK_WOOD) + box(70, -11, 4, 11, DARK_WOOD) + box(28, -20, 22, 6, '#d4d4d4') + box(45, -18, 3, 2, '#6cb2eb', later('led', 0.4)) +
  [0, 1, 2].map(life => `<path d="M${100 + life * 15}-92h3v-3h3v3h3v6h-3v3h-3v-3h-3z" transform="translate(0 4)" fill="${life === 2 ? '#48484c' : '#f0616d'}"/>`).join('') +
  box(96, -10, 56, 10, '#3d4a66') + box(92, -6, 64, 6, '#33405a') + box(102, -14, 44, 4, '#3d4a66') +
  box(164, -84, 32, 84, '#1f4076') + box(164, -84, 32, 11, ORANGE) + box(168, -69, 24, 24, '#0c1220') + box(164, -40, 32, 5, '#2b528f') + box(171, -47, 2, 7, STEEL) + box(170, -50, 4, 4, '#f0616d') + box(181, -43, 3, 3, '#e2c08d') + box(187, -43, 3, 3, '#7fc98a') +
  `<g class="march">${[0, 1, 2].map(row => [0, 1, 2].map(column => box(170 + column * 6.5, -66 + row * 5, 3.5, 2.5, ['#7fc98a', '#6cb2eb', '#e2c08d'][row] ?? '')).join('')).join('')}</g>` + box(178, -49, 4, 2, '#fff')

const BLACKBOARD =
  box(BOARD.left - 4, BOARD.top - 4, BOARD.right - BOARD.left + 8, BOARD.foot - BOARD.top + 8, WOOD) + box(BOARD.left, BOARD.top, BOARD.right - BOARD.left, BOARD.foot - BOARD.top, SLATE) +
  box(20, BOARD.foot + 1, 12, 2.5, '#fff') + box(36, BOARD.foot + 1, 9, 2.5, ORANGE) + box(49, BOARD.foot + 1, 10, 2.5, '#8fd0ff')

const ROOF =
  box(20, -58, 3, 58, '#5b5f66') + [-50, -38, -26].map(y => box(14, y, 15, 2, '#5b5f66')).join('') + box(19, -63, 5, 5, '#ff5a4a', later('led', 0)) +
  // The telescope, on its three legs
  '<path d="M80-26l-12 26M80-26l12 26M80-26v26" fill="none" stroke="#7a5539" stroke-width="3"/>' + `<g class="pan" style="transform-origin:80px -28px"><g transform="rotate(35 80 -28)">${box(38, -35, 48, 12, STEEL)}${box(32, -37, 9, 16, '#d4d4d4')}${box(84, -32, 10, 6, '#5b5f66')}</g></g>`

export const CLOCK = { x: LIFT, y: FLOORS.roof - 90 }

// What of the house is not the same every day
export type Extras = { quotes: string; trophies: string; plant: string; crewOf: (room: Room) => string }

export function furnish({ line, soft, surfaces }: Palette, { quotes, trophies, plant, crewOf }: Extras) {
  const inside: Record<Room, string> = { study: STUDY, servers: SERVERS, gym: GYM + trophies, games: GAMES, board: BLACKBOARD, roof: ROOF + plant }
  const floor = (room: Room) => {
    const dusk = room === 'roof' ? '' : box(8, -HEIGHTS[room], 192, HEIGHTS[room], surfaces[1], ` class="dim-${room}" opacity=".34"`)
    // Its edge, lighter where it catches the light
    return `<g transform="translate(0 ${FLOORS[room]})">${WALLS[room]}${inside[room]}${dusk}${box(8, 0, 192, 4, line)}${box(8, 0, 192, 1, '#8a7468')}</g>${room === 'board' ? quotes : ''}${crewOf(room)}`
  }
  const top = FLOORS.roof
  const [left, right] = [LIFT - 32, LIFT + 32]
  const landings = Object.values(FLOORS).filter(y => y !== top).map(y => `M${left} ${y - 1}l9-8h46l9 8`).join('')
  return {
    defs: '<clipPath id="belt"><rect x="14" y="-4" width="66" height="2"/></clipPath><clipPath id="screen"><rect x="15" y="-77" width="66" height="40"/></clipPath>',
    // From the ground up, so that each floor's edge lies over the ceiling under it
    floors: (['study', 'gym', 'servers', 'games', 'board', 'roof'] as const).map(floor),
    // The lift's shaft, deeper than it is lit
    shaft:
      box(left, top, 64, FLOORS.study - top, '#0b0a0a', ' opacity=".7"') + box(left + 9, top, 46, FLOORS.study - top, '#141212', ' opacity=".8"') + `<path d="${landings}" stroke="${line}" stroke-opacity=".6" fill="none"/>` +
      `<path d="M${left} ${top}V${FLOORS.study}M${right} ${top}V${FLOORS.study}" fill="none" stroke="${line}" stroke-opacity=".7"/><path d="M${LIFT} ${top - 60}V${FLOORS.study}" fill="none" stroke="${line}" stroke-width="1.500" stroke-dasharray="3 4"/>` +
      `<path d="M203 ${top}V${top - 60}H267V${top}" fill="none" stroke="${line}" stroke-width="3"/>${box(LIFT - 4, top - 72, 8, 12, line)}`,
    lift: box(left, 0, 64, 3, soft) + `<path d="M${left} 0l9-7h46l9 7z" fill="${soft}" opacity=".35"/>`,
  }
}
