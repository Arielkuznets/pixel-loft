// Everything in the house moves on one beat, or on a multiple of it, so that what changes together is seen together
export const BEATS = 30

export const onBeat = (second: number) => Math.round(second * BEATS) / BEATS

// How a part that comes and goes is shown and hidden. Never by its opacity: a group whose opacity moves is painted apart
// from the rest and then laid over it, for every frame, and many of those weigh more than all the house. A part inside
// one that is hidden stays hidden with it.
export const SEEN = 'visibility:inherit'
export const UNSEEN = 'visibility:hidden'

// A number as CSS and SVG take it, with nothing to spare
export const short = (value: number, digits = 1) => String(Number(value.toFixed(digits)))
