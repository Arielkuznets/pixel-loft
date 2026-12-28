// Orange squares that scatter from the corners of the window and thin out toward the words in its middle. They keep
// still, so that a window without the house has nothing in it that moves. The app paints a scene like that once, and one
// that moves up to sixty times a second.

// The same numbers every time, so the picture never changes between draws
export function numbers(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

const GRID = 18

// Where each cloud starts, and how far it reaches across and down
const CLOUDS = [
  { x: 1600, y: 0, across: 620, down: 430 },
  { x: 1600, y: 1000, across: 520, down: 330 },
]
const SHADES = [0.12, 0.24, 0.42, 0.75]

export function dust(color: string): string {
  const next = numbers(29)
  const paths = SHADES.map(() => '')
  for (const { x, y, across, down } of CLOUDS) {
    for (let column = 0; column * GRID < across; column += 1) {
      for (let row = 0; row * GRID < down; row += 1) {
        // 1 in the corner, 0 where the cloud ends
        const near = 1 - Math.hypot((column * GRID) / across, (row * GRID) / down)
        const chance = next()
        const strength = next()
        if (near <= 0 || chance > near ** 1.5) continue
        const shade = Math.min(SHADES.length - 1, Math.floor(near * strength * 5.5))
        const size = GRID - 3
        const left = x - (column + 1) * GRID
        const top = y === 0 ? row * GRID : y - (row + 1) * GRID
        paths[shade] += `M${left} ${top}h${size}v${size}h-${size}z`
      }
    }
  }
  const glow = (id: string, cx: number, cy: number, r: number, strength: number) =>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${color}" stop-opacity="${strength}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
  const floating = [[1190, 420], [1290, 560], [1420, 480], [1130, 250], [1530, 610], [1240, 700]].map(([x, y]) => `M${x} ${y}h9v9h-9z`).join('')
  return (
    `<defs>${glow('high', 1600, 0, 900, 0.15)}${glow('low', 60, 1000, 760, 0.1)}</defs><rect width="1600" height="1000" fill="url(#high)"/><rect width="1600" height="1000" fill="url(#low)"/>` +
    `<g fill="${color}">${paths.map((path, shade) => `<path d="${path}" opacity="${SHADES[shade]}"/>`).join('')}<path d="${floating}" opacity=".25"/></g>`
  )
}
