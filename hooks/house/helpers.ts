import type { Helper } from '../../types'
import { clip, escape } from '../draw'
import { SEEN, UNSEEN, onBeat, short } from './beat'
import { helper } from './figure'
import { FLOORS, type Room } from './motion'

// Every agent at work for the person is one more small creature in the house. It carries a parcel across its floor, sees
// to it there and comes back for the next, under a tag that says what it is at.

const COLORS = ['#6cb2eb', '#7fc98a', '#c792ea', '#e2c08d', '#f0849a', '#5fc7c0']
// The floors they take, the first of them first; past six, they share
const POSTS: readonly Room[] = ['servers', 'study', 'games', 'board', 'gym', 'roof']
// More of them at once would make the drawing longer than the app takes
export const CREW_LIMIT = 8

const LETTERS = 20
const LAP = 20
// How long one is seen after its work is done
export const FAREWELL = 3.4

const EYES = '<path d="M-7-15h2v4h-2zM5-15h2v4h-2z"/>'
const PARCEL = '<path d="M-8-32h16v11h-16z" fill="#b98a58"/><path d="M-1.500-32h3v11h-3z" fill="#e2c08d"/>'

function tag(words: string, color: string) {
  const text = clip(words, LETTERS)
  const width = short([...text].length * 4.7 + 10)
  return `<rect x="-${short(Number(width) / 2)}" y="-46" width="${width}" height="11" rx="2" fill="#121212" stroke="${color}" stroke-opacity=".7"/><text class="g" y="-38" text-anchor="middle">${escape(text)}</text>`
}

const roomOf = (post: number): Room => POSTS[post % POSTS.length] ?? 'study'

function one({ task, post, since, doneAt }: Helper, now: number) {
  const color = COLORS[post % COLORS.length] ?? '#fff'
  // Done, it stops where it was
  const age = Math.max(0, (doneAt ?? now) - since) / 1000
  // The second on a floor is half a lap behind the first
  const lap = onBeat((age + (post >= POSTS.length ? LAP / 2 : 0)) % LAP)
  const delay = ` style="animation-delay:-${short(lap, 3)}s"`
  const isDone = doneAt !== null
  const body = isDone
    ? `${helper(color, standing => standing)}<g fill="#000">${EYES}</g>${tag('Done!', color)}`
    : `${helper(color, (standing, stepping) => `<g class="stops"${delay}>${standing}</g><g class="goes"${delay} visibility="hidden">${stepping}</g>`)}<g class="faces"${delay} fill="#000">${EYES}</g><g class="cargo"${delay}>${PARCEL}</g>${tag(task, color)}`
  const [stage, gone] = isDone ? ['leave', (now - doneAt) / 1000] : ['arrive', age]
  return `<g transform="translate(54 ${FLOORS[roomOf(post)]})"><g class="patrol${isDone ? ' halt' : ''}"${delay}><g class="${stage}" style="animation-delay:-${short(Math.min(60, Math.max(0, gone)), 2)}s">${body}</g></g></g>`
}

// Those on a floor
export function crewOf(room: Room, helpers: readonly Helper[], now: number): string {
  return helpers.filter(({ post }) => post < CREW_LIMIT && roomOf(post) === room).map(each => one(each, now)).join('')
}

// The first floor nobody has
export function freePost(helpers: readonly Helper[]): number {
  const taken = new Set(helpers.map(({ post }) => post))
  let post = 0
  while (taken.has(post)) post += 1
  return post
}

export const CREW_MOTION =
  // Across with the parcel for seven seconds, three there, seven back, three here
  `.patrol{animation:patrol ${LAP}s steps(70) infinite}@keyframes patrol{0%{transform:translateX(0)}35%,50%{transform:translateX(104px)}85%,100%{transform:translateX(0)}}.halt{animation-play-state:paused}` +
  `.goes{animation:goes ${LAP}s step-end infinite}@keyframes goes{0%{${SEEN}}35%{${UNSEEN}}50%{${SEEN}}85%{${UNSEEN}}}.stops{animation:stops ${LAP}s step-end infinite}@keyframes stops{0%{${UNSEEN}}35%{${SEEN}}50%{${UNSEEN}}85%{${SEEN}}}` +
  `.faces{animation:faces ${LAP}s step-end infinite}@keyframes faces{0%{transform:translateX(2px)}35%{transform:translate(1px,2px)}50%{transform:translateX(-2px)}85%{transform:translate(0,2px)}}` +
  `.cargo{animation:cargo ${LAP}s step-end infinite}@keyframes cargo{0%{${SEEN}}42%{${UNSEEN}}92%{${SEEN}}}` +
  '.arrive{animation:arrive .6s cubic-bezier(.3,1.6,.5,1) both}@keyframes arrive{0%{transform:scale(0)}100%{transform:scale(1)}}' +
  `.leave{animation:leave ${FAREWELL}s linear both}@keyframes leave{0%,8%,16%{transform:translateY(0)}4%{transform:translateY(-9px)}12%{transform:translateY(-6px)}88%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(0)}}`
