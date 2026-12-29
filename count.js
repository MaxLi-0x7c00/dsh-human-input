/**
 * Pure counting and event folding for human-authored input.
 *
 * A Session projection state must stay plain JSON so the Host can persist and
 * restore it. `viewOf` memoizes the client-visible totals per state object so
 * unchanged counts keep the same view reference.
 */

export const PROJECTION_KEY = 'humanInput'
export const STATE_VERSION = 2

const HAN_RE = /\p{Script=Han}/u
const WORD_RE = /[A-Za-z]+(?:['-][A-Za-z]+)*/g

/** Normalize a SessionLogOffset-like value to a non-negative safe integer. */
export function normalizeOffset(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}

/**
 * Whether a Session participates in human-input accounting.
 *
 * Subagent sessions are excluded entirely: their `kind: 'user'` messages are
 * mostly delegated task prompts rather than human typing. Side conversations
 * and ordinary forks remain eligible, but only their own post-seed events
 * count.
 * @param header - Session header metadata.
 * @returns true when the Session's human messages belong in the totals.
 */
export function isEligibleSession(header) {
  if (header === null || typeof header !== 'object') return true
  if (header.origin === 'subagent') return false
  const depth = header.delegationDepth
  return !(typeof depth === 'number' && Number.isFinite(depth) && depth > 0)
}

/**
 * Concatenate only the text blocks of a message content array.
 * @param content - user/message content blocks.
 * @returns the concatenated text; image, file, and other blocks are ignored.
 */
export function extractText(content) {
  if (!Array.isArray(content)) return ''
  let text = ''
  for (const block of content) {
    if (block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string') {
      text += block.text
    }
  }
  return text
}

/**
 * Measure one text string by Unicode code point, Han script, and Latin words.
 * @param text - text to measure.
 * @returns `chars` counts every code point; `hanChars` counts Han characters;
 *   `latinWords` counts runs of ASCII Latin letters with internal `'` or `-`.
 */
export function countText(text) {
  const source = typeof text === 'string' ? text : ''
  let chars = 0
  let hanChars = 0
  for (const char of source) {
    chars += 1
    if (HAN_RE.test(char)) hanChars += 1
  }
  const words = source.match(WORD_RE)
  return { chars, hanChars, latinWords: words === null ? 0 : words.length }
}

/**
 * Measure the text blocks of one user message.
 * @param content - user/message content blocks.
 * @returns character, Han, and Latin-word counts.
 */
export function countMessageContent(content) {
  return countText(extractText(content))
}

/**
 * Whether an event is an eligible human-authored message at or after the seed cut.
 * @param event - Session event.
 * @param cut - inheritedEventCount; events before this seq are inherited seed events.
 * @returns true for a human user/message event.
 */
export function isHumanMessageEvent(event, cut = 0) {
  if (event === null || typeof event !== 'object') return false
  if (event.type !== 'user/message') return false
  if (!(typeof event.seq === 'number' && Number.isFinite(event.seq) && event.seq >= normalizeOffset(cut))) return false
  return event.data?.source?.kind === 'user'
}

/**
 * Build the empty projection state for one Session.
 * @param header - immutable Session header.
 * @param inheritedEventCount - exact inherited seed prefix length.
 * @returns plain JSON initial state.
 */
export function initState(header, inheritedEventCount) {
  return {
    cut: normalizeOffset(inheritedEventCount),
    eligible: isEligibleSession(header),
    chars: 0,
    maxChars: 0,
    messages: 0,
    hanChars: 0,
    latinWords: 0,
    turns: 0,
    activeTurns: 0,
    firstAt: null,
    lastAt: null,
    turnHasHuman: false,
    pendingHuman: false,
  }
}

function eventTime(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

/**
 * Pure transition over one committed Session event.
 *
 * Unrelated events and inherited seed events return the same state reference.
 * A `turn/start` opens a turn; human messages are attributed to the most recent
 * turn/start by event order. A human message seen before any turn/start is
 * attributed to the next turn/start.
 * @param state - previous state.
 * @param event - next committed event.
 * @returns next state.
 */
export function applyState(state, event) {
  if (state === null || typeof state !== 'object') return state
  if (state.eligible !== true) return state
  if (event === null || typeof event !== 'object') return state
  if (!(typeof event.seq === 'number' && Number.isFinite(event.seq) && event.seq >= state.cut)) return state

  if (event.type === 'turn/start') {
    const openedWithPending = state.pendingHuman === true
    return {
      ...state,
      turns: state.turns + 1,
      activeTurns: state.activeTurns + (openedWithPending ? 1 : 0),
      turnHasHuman: openedWithPending,
      pendingHuman: false,
    }
  }

  if (event.type !== 'user/message') return state
  if (event.data?.source?.kind !== 'user') return state

  const measured = countMessageContent(event.data?.content)
  const time = eventTime(event.time)
  const firstAt = state.firstAt === null && time !== null ? time : state.firstAt
  const lastAt = time !== null ? time : state.lastAt

  let activeTurns = state.activeTurns
  let turnHasHuman = state.turnHasHuman
  let pendingHuman = state.pendingHuman
  if (pendingHuman !== true && turnHasHuman !== true) {
    if (state.turns > 0) {
      activeTurns += 1
      turnHasHuman = true
    } else {
      pendingHuman = true
    }
  }

  return {
    ...state,
    chars: state.chars + measured.chars,
    maxChars: measured.chars > state.maxChars ? measured.chars : state.maxChars,
    messages: state.messages + 1,
    hanChars: state.hanChars + measured.hanChars,
    latinWords: state.latinWords + measured.latinWords,
    activeTurns,
    firstAt,
    lastAt,
    turnHasHuman,
    pendingHuman,
  }
}

function countOrZero(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}

function timeOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

const viewCache = new WeakMap()

/**
 * Project a state to its client-visible totals, reusing the view object per state.
 * @param state - projection state.
 * @returns compact totals view.
 */
export function viewOf(state) {
  if (state === null || typeof state !== 'object') {
    return { chars: 0, maxChars: 0, messages: 0, hanChars: 0, latinWords: 0, turns: 0, activeTurns: 0, firstAt: null, lastAt: null }
  }
  const cached = viewCache.get(state)
  if (cached !== undefined) return cached
  const view = {
    chars: countOrZero(state.chars),
    maxChars: countOrZero(state.maxChars),
    messages: countOrZero(state.messages),
    hanChars: countOrZero(state.hanChars),
    latinWords: countOrZero(state.latinWords),
    turns: countOrZero(state.turns),
    activeTurns: countOrZero(state.activeTurns),
    firstAt: timeOrNull(state.firstAt),
    lastAt: timeOrNull(state.lastAt),
  }
  viewCache.set(state, view)
  return view
}

/**
 * Fold one complete Session snapshot from its initial state.
 * @param snapshot - `{ session, inheritedEventCount, events }`.
 * @param observer - optional hooks for turn and human-message timestamps.
 *   `onHuman(time, chars, measured)` receives the message's per-script counts too.
 * @returns final projection state.
 */
export function foldSession(snapshot, observer) {
  const header = snapshot?.session ?? snapshot?.header ?? null
  const cut = normalizeOffset(snapshot?.inheritedEventCount)
  const events = Array.isArray(snapshot?.events) ? snapshot.events : []
  let state = initState(header, cut)
  if (state.eligible !== true) return state

  for (const event of events) {
    if (event === null || typeof event !== 'object') continue
    if (!(typeof event.seq === 'number' && Number.isFinite(event.seq) && event.seq >= cut)) continue
    const previous = state
    state = applyState(state, event)
    if (state === previous || observer === undefined || observer === null) continue
    if (state.turns > previous.turns && typeof observer.onTurn === 'function') {
      observer.onTurn(event.time)
    }
    if (state.messages > previous.messages && typeof observer.onHuman === 'function') {
      observer.onHuman(event.time, state.chars - previous.chars, {
        chars: state.chars - previous.chars,
        hanChars: state.hanChars - previous.hanChars,
        latinWords: state.latinWords - previous.latinWords,
      })
    }
  }
  return state
}

function requirePlainObject(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be a plain object`)
  }
  return value
}

function requireBoolean(value, field) {
  if (typeof value !== 'boolean') throw new TypeError(`humanInput.${field} must be a boolean`)
  return value
}

function requireCount(value, field) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`humanInput.${field} must be a non-negative safe integer`)
  }
  return value
}

function requireTime(value, field) {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`humanInput.${field} must be null or a non-negative finite number`)
  }
  return value
}

/** Self-contained validator for persisted projection state; only `.parse` is used by the Host. */
export const stateSchema = {
  parse(value) {
    const source = requirePlainObject(value, 'humanInput state')
    return {
      cut: requireCount(source.cut, 'cut'),
      eligible: requireBoolean(source.eligible, 'eligible'),
      chars: requireCount(source.chars, 'chars'),
      maxChars: requireCount(source.maxChars, 'maxChars'),
      messages: requireCount(source.messages, 'messages'),
      hanChars: requireCount(source.hanChars, 'hanChars'),
      latinWords: requireCount(source.latinWords, 'latinWords'),
      turns: requireCount(source.turns, 'turns'),
      activeTurns: requireCount(source.activeTurns, 'activeTurns'),
      firstAt: requireTime(source.firstAt, 'firstAt'),
      lastAt: requireTime(source.lastAt, 'lastAt'),
      turnHasHuman: requireBoolean(source.turnHasHuman, 'turnHasHuman'),
      pendingHuman: requireBoolean(source.pendingHuman, 'pendingHuman'),
    }
  },
}

/** Self-contained validator for the wire view; only `.parse` is used by the Host. */
export const viewSchema = {
  parse(value) {
    const source = requirePlainObject(value, 'humanInput view')
    return {
      chars: requireCount(source.chars, 'chars'),
      maxChars: requireCount(source.maxChars, 'maxChars'),
      messages: requireCount(source.messages, 'messages'),
      hanChars: requireCount(source.hanChars, 'hanChars'),
      latinWords: requireCount(source.latinWords, 'latinWords'),
      turns: requireCount(source.turns, 'turns'),
      activeTurns: requireCount(source.activeTurns, 'activeTurns'),
      firstAt: requireTime(source.firstAt, 'firstAt'),
      lastAt: requireTime(source.lastAt, 'lastAt'),
    }
  },
}

/** Registered Session projection unit for human-authored input totals. */
export const humanInputProjection = {
  key: PROJECTION_KEY,
  stateSchema,
  stateVersion: STATE_VERSION,
  init: initState,
  apply: applyState,
  wire: {
    summary: true,
    viewSchema,
    view: viewOf,
  },
}
