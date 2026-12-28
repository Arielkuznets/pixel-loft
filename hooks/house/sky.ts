import { numbers } from './dust'

// The sky over the roof, and the clock on it, at the person's own hour

const box = (x: number, y: number, width: number, height: number, color: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"${extra}/>`

// Minutes the person's clock is behind the world's: at a moment, and on the first of January and of July
type Zone = { now: number; january: number; july: number }
const zoneOf = (date: Date): Zone => ({
  now: date.getTimezoneOffset(),
  january: new Date(date.getFullYear(), 0, 1).getTimezoneOffset(),
  july: new Date(date.getFullYear(), 6, 1).getTimezoneOffset(),
})

// Hours the sun comes up and goes down on a day of the year. A mod isn't told where on earth it runs, so this is a
// middle latitude, turned about for the south, where the clocks go forward in January.
export function sunHours(date: Date, zone = zoneOf(date)) {
  const start = new Date(date.getFullYear(), 0, 1)
  const day = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - start.getTime()) / 86_400_000)
  const isSummerTime = zone.now < Math.max(zone.january, zone.july)
  const noon = 11.7 + (isSummerTime ? 1 : 0)
  const half = 6 + 1.1 * Math.sin(((day - 80) / 365) * 2 * Math.PI) * (zone.january < zone.july ? -1 : 1)
  return { rise: noon - half, set: noon + half }
}

export function skyAt(date: Date) {
  const hour = date.getHours() + date.getMinutes() / 60
  const { rise, set } = sunHours(date)
  const isDay = hour >= rise && hour < set
  const night = 24 - (set - rise)
  // How much of the day, or of the night, has gone by
  const share = isDay ? (hour - rise) / (set - rise) : ((hour - set + 24) % 24) / night
  return { isDay, share, isLow: isDay && (share < 0.1 || share > 0.88) }
}

// One shape, so that where its parts lie over each other it is no darker
const cloud = (x: number, y: number, delay: number) =>
  `<path class="cloud" style="animation-delay:-${delay}s" d="M${x} ${y + 6}h40v7h-40zM${x + 7} ${y}h18v7h-18zM${x + 18} ${y + 3}h14v4h-14z" fill="#c9ced6" opacity=".55"/>`

export function sky(date: Date): string {
  const { isDay, share, isLow } = skyAt(date)
  const x = 24 + share * 150
  const y = 190 - Math.sin(share * Math.PI) * 58
  const haze = isLow ? '#d97757' : '#5b93c7'
  if (isDay) {
    return (
      `<defs><radialGradient id="haze"><stop offset="0" stop-color="${haze}" stop-opacity=".42"/><stop offset="1" stop-color="${haze}" stop-opacity="0"/></radialGradient></defs><ellipse cx="110" cy="176" rx="250" ry="150" fill="url(#haze)"/>` +
      `<g>${box(x - 9, y - 13, 18, 26, '#f3b27a')}${box(x - 13, y - 9, 26, 18, '#f3b27a')}${box(x - 9, y - 9, 18, 18, '#ffd9a0')}</g>` +
      cloud(30, 150, 0) + cloud(128, 128, 30)
    )
  }
  const next = numbers(53)
  const [still, twinkling] = [[] as string[], ['', '', '']]
  for (let index = 0; index < 30; index += 1) {
    const size = next() > 0.8 ? 2.5 : 1.5
    const [left, top] = [Math.round(10 + next() * 280), Math.round(100 + next() * 130)]
    if (index % 3 === 0) twinkling[(index / 3) % 3] += `M${left} ${top}h${size}v${size}h-${size}z`
    else still.push(box(left, top, size, size, '#fff', ` opacity="${(0.35 + next() * 0.5).toFixed(2)}"`))
  }
  const stars = still.join('') + twinkling.map((path, turn) => `<path class="star" style="animation-delay:-${turn * 2}s" d="${path}" fill="#fff"/>`).join('')
  return (
    `${stars}<path class="comet" d="M190 128l16-9.600" fill="none" stroke="#fff" stroke-width="2" opacity="0"/>` +
    // A crescent: the moon, less the squares the night covers
    `<path d="M${x - 6} ${y - 14}h12v4h4v4h-6v4h-4v8h4v4h6v4h-4v4h-12v-4h-4v-4h-4v-16h4v-4h4z" fill="#f1e6c4"/>`
  )
}

export function clock(date: Date, x: number, y: number): { face: string; motion: string } {
  const minute = (date.getMinutes() + date.getSeconds() / 60) * 6
  const hour = ((date.getHours() % 12) + date.getMinutes() / 60) * 30
  const hand = (name: string, angle: number, length: number, width: number, color: string) =>
    `<g transform="translate(${x} ${y})"><path class="${name}" transform="rotate(${angle.toFixed(1)})" d="M0 3V-${length}" fill="none" stroke="${color}" stroke-width="${width}"/></g>`
  // A step a minute
  const turn = (name: string, angle: number, seconds: number, steps = seconds / 60) =>
    `.${name}{animation:${name} ${seconds}s steps(${steps}) infinite}@keyframes ${name}{from{transform:rotate(${angle.toFixed(2)}deg)}to{transform:rotate(${(angle + 360).toFixed(2)}deg)}}`
  const ticks = [0, 90, 180, 270].map(angle => `<path transform="translate(${x} ${y}) rotate(${angle})" d="M0-14.500v-3" fill="none" stroke="#a9a9ad" stroke-width="2"/>`).join('')
  return {
    face: `<circle cx="${x}" cy="${y}" r="21" fill="#1a1a1c" stroke="#5c4a42" stroke-width="3"/>${ticks}${hand('hour', hour, 9.5, 3, '#ededed')}${hand('minute', minute, 14, 2, '#ededed')}<circle cx="${x}" cy="${y}" r="2" fill="#d97757"/>`,
    motion: turn('hour', hour, 43_200) + turn('minute', minute, 3600),
  }
}
