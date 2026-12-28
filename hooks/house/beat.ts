// Everything in the house moves on one beat, or on a multiple of it. What changes together is painted together, so the
// window is painted again only when something in it has moved.
export const BEATS = 30

export const onBeat = (second: number) => Math.round(second * BEATS) / BEATS

// A number as CSS and SVG take it, with nothing to spare
export const short = (value: number, digits = 1) => String(Number(value.toFixed(digits)))
