import type { Growth } from '../types'
import { type Picture, write } from './draw'
import { earned } from './growth'
import { TROPHIES, pixels } from './house/trophies'
import type { Palette } from './palette'

// All the trophies at a size to read: what each is for, and how far the person is on the way to it

const [CELL_WIDTH, CELL_HEIGHT, COLUMNS] = [167, 48, 4]
const [LEFT, TOP] = [20, 54]
// How long the bar is that fills up on the way to a trophy
const BAR = 60

export function trophyCard(growth: Growth, palette: Palette): Picture {
  const have = new Set(earned(growth))
  const [, page] = palette.surfaces
  const width = LEFT * 2 + CELL_WIDTH * COLUMNS - 12
  const height = TOP + CELL_HEIGHT * Math.ceil(TROPHIES.length / COLUMNS) + 6
  const days = `${growth.days} ${growth.days === 1 ? 'day' : 'days'} of work`
  const cells = TROPHIES.map((trophy, index) => {
    const [x, y] = [LEFT + (index % COLUMNS) * CELL_WIDTH, TOP + Math.floor(index / COLUMNS) * CELL_HEIGHT]
    const isEarned = have.has(trophy.id)
    const done = Math.min(trophy.goal, trophy.count(growth))
    const filled = ((BAR * done) / trophy.goal).toFixed(1)
    // Many a goal is one of a thing, and is there or not
    const way = isEarned || trophy.goal === 1 ? trophy.how : `${done} of ${trophy.goal}`
    return (
      pixels(trophy.picture, x, y, 3, isEarned ? undefined : palette.surfaces[3]) +
      write(trophy.name, x + 34, y + 13, 12, isEarned ? palette.text : palette.muted, ' font-weight="600"') +
      (isEarned || trophy.goal === 1
        ? write(way, x + 34, y + 28, 9.5, isEarned ? palette.muted : palette.comment)
        : `<path d="M${x + 34} ${y + 23}h${BAR}v4h-${BAR}z" fill="${palette.surfaces[3]}"/><path d="M${x + 34} ${y + 23}h${filled}v4h-${filled}z" fill="${palette.status}"/>${write(way, x + BAR + 40, y + 28, 9.5, palette.comment)}`)
    )
  }).join('')
  return {
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
      `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="6" fill="${page}" stroke="${palette.line}"/>` +
      write(`Trophies ${have.size} of ${TROPHIES.length}`, LEFT, 29, 14, palette.accent, ' font-weight="700"') + write(days, LEFT + 180, 29, 11, palette.muted) + `<path d="M${LEFT} 40h${width - LEFT * 2}" fill="none" stroke="${palette.line}" stroke-opacity=".6"/>${cells}</svg>`,
    width,
    height,
  }
}
