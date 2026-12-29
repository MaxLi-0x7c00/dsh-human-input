import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyState,
  countMessageContent,
  countText,
  extractText,
  foldSession,
  humanInputProjection,
  initState,
  isEligibleSession,
  isHumanMessageEvent,
  stateSchema,
  viewOf,
  viewSchema,
} from '../count.js'

test('countText counts code points, Han characters, and Latin words', () => {
  const text = "你好，DeepSeek Harness! don't stop — 3.5 版本"
  assert.deepEqual(countText(text), {
    chars: [...text].length,
    hanChars: 4,
    latinWords: 4,
  })
  assert.deepEqual(countText(''), { chars: 0, hanChars: 0, latinWords: 0 })
  assert.deepEqual(countText('😀 一二三'), { chars: 5, hanChars: 3, latinWords: 0 })
})

test('extractText takes only text blocks and countMessageContent sums them', () => {
  const content = [
    { type: 'text', text: 'hello ' },
    { type: 'image', attachmentId: 'a1' },
    { type: 'text', text: '世界' },
    { type: 'file', name: 'a.txt' },
  ]
  assert.equal(extractText(content), 'hello 世界')
  assert.deepEqual(countMessageContent(content), { chars: 8, hanChars: 2, latinWords: 1 })
  assert.deepEqual(countMessageContent(null), { chars: 0, hanChars: 0, latinWords: 0 })
})

test('isEligibleSession excludes subagents and delegation children only', () => {
  assert.equal(isEligibleSession({ origin: 'subagent' }), false)
  assert.equal(isEligibleSession({ delegationDepth: 1 }), false)
  assert.equal(isEligibleSession({ origin: 'side', delegationDepth: 0 }), true)
  assert.equal(isEligibleSession({ origin: 'rewind', delegationDepth: 0 }), true)
  assert.equal(isEligibleSession({}), true)
  assert.equal(isEligibleSession(null), true)
})

test('isHumanMessageEvent requires kind user, user/message, and seq at or after cut', () => {
  const event = { type: 'user/message', seq: 4, data: { source: { kind: 'user' }, content: [] } }
  assert.equal(isHumanMessageEvent(event, 4), true)
  assert.equal(isHumanMessageEvent(event, 5), false)
  assert.equal(isHumanMessageEvent({ ...event, data: { source: { kind: 'runtime-context' }, content: [] } }), false)
  assert.equal(isHumanMessageEvent({ ...event, type: 'assistant/message' }), false)
})

test('applyState ignores unrelated and seed events by identity', () => {
  const state = initState({ id: 's', createdAt: 1, isSeeded: true }, 3)
  assert.equal(applyState(state, { type: 'turn/start', seq: 2, time: 1 }), state)
  assert.equal(applyState(state, { type: 'step/start', seq: 5, time: 1 }), state)
  assert.equal(applyState(state, { type: 'user/message', seq: 6, time: 1, data: { source: { kind: 'skill-catalog' }, content: [] } }), state)
})

test('applyState attributes messages to turns and computes active turns', () => {
  let state = initState({}, 0)
  state = applyState(state, { type: 'turn/start', seq: 0, time: 100 })
  state = applyState(state, { type: 'user/message', seq: 1, time: 101, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '你好 world' }] } })
  state = applyState(state, { type: 'user/message', seq: 2, time: 102, data: { source: { kind: 'user' }, content: [{ type: 'text', text: ' more' }] } })
  state = applyState(state, { type: 'turn/start', seq: 3, time: 200 })
  state = applyState(state, { type: 'turn/start', seq: 4, time: 300 })
  state = applyState(state, { type: 'user/message', seq: 5, time: 301, data: { source: { kind: 'user' }, content: [{ type: 'image' }] } })
  assert.equal(state.chars, 13)
  assert.equal(state.maxChars, 8)
  assert.equal(state.messages, 3)
  assert.equal(state.hanChars, 2)
  assert.equal(state.latinWords, 2)
  assert.equal(state.turns, 3)
  assert.equal(state.activeTurns, 2)
  assert.equal(state.firstAt, 101)
  assert.equal(state.lastAt, 301)
  assert.equal(state.pendingHuman, false)
})

test('applyState attributes a pre-turn human message to the first following turn', () => {
  let state = initState({}, 0)
  state = applyState(state, { type: 'user/message', seq: 0, time: 10, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'hi' }] } })
  assert.equal(state.activeTurns, 0)
  assert.equal(state.pendingHuman, true)
  state = applyState(state, { type: 'turn/start', seq: 1, time: 20 })
  assert.equal(state.turns, 1)
  assert.equal(state.activeTurns, 1)
  assert.equal(state.pendingHuman, false)
  assert.equal(state.turnHasHuman, true)
})

test('subagent sessions fold to zero totals', () => {
  const snapshot = {
    session: { id: 'c', createdAt: 1, isSeeded: false, origin: 'subagent' },
    inheritedEventCount: 0,
    events: [
      { type: 'turn/start', seq: 0, time: 1 },
      { type: 'user/message', seq: 1, time: 2, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'delegated prompt' }] } },
    ],
  }
  const state = foldSession(snapshot)
  assert.equal(state.eligible, false)
  assert.deepEqual(viewOf(state), { chars: 0, maxChars: 0, messages: 0, hanChars: 0, latinWords: 0, turns: 0, activeTurns: 0, firstAt: null, lastAt: null })
})

test('foldSession respects the inherited cut and reports timestamps', () => {
  const turns = []
  const human = []
  const snapshot = {
    session: { id: 's', createdAt: 1, isSeeded: true, origin: 'side' },
    inheritedEventCount: 2,
    events: [
      { type: 'turn/start', seq: 0, time: 1 },
      { type: 'user/message', seq: 1, time: 2, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'seed' }] } },
      { type: 'turn/start', seq: 2, time: 3 },
      { type: 'user/message', seq: 3, time: 4, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'own' }] } },
    ],
  }
  const state = foldSession(snapshot, { onTurn: time => turns.push(time), onHuman: (time, chars) => human.push([time, chars]) })
  assert.equal(state.chars, 3)
  assert.equal(state.messages, 1)
  assert.equal(state.maxChars, 3)
  assert.equal(state.turns, 1)
  assert.deepEqual(turns, [3])
  assert.deepEqual(human, [[4, 3]])
})

test('viewOf is reference-stable per state and schemas validate plain JSON', () => {
  const state = initState({}, 0)
  const a = viewOf(state)
  assert.equal(viewOf(state), a)
  const next = applyState(state, { type: 'turn/start', seq: 0, time: 1 })
  assert.notEqual(viewOf(next), a)
  assert.deepEqual(stateSchema.parse(JSON.parse(JSON.stringify(next))), next)
  assert.deepEqual(viewSchema.parse(a), a)
  assert.throws(() => stateSchema.parse({ ...state, chars: -1 }), TypeError)
  assert.throws(() => viewSchema.parse({ ...a, messages: 'x' }), TypeError)
})

test('humanInputProjection declares the expected contract', () => {
  assert.equal(humanInputProjection.key, 'humanInput')
  assert.equal(humanInputProjection.wire.summary, true)
  assert.equal(humanInputProjection.stateVersion, 2)
})
