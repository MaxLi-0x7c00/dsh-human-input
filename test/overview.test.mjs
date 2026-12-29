import assert from 'node:assert/strict'
import test from 'node:test'
import { OverviewScanner, aggregateOverview, emptyOverview, localDayKey, localHour, recentDayKeys } from '../overview.js'

const DAY_MS = 86_400_000

function localTime(year, month, day, hour = 12, minute = 0) {
  return new Date(year, month - 1, day, hour, minute).getTime()
}

function snapshotFor(header, events, inheritedEventCount = 0) {
  return { session: header, inheritedEventCount, events }
}

test('local day and hour helpers format Host-local time', () => {
  const time = localTime(2026, 12, 25, 9, 30)
  assert.equal(localDayKey(time), '2026-12-25')
  assert.equal(localHour(time), 9)
  const keys = recentDayKeys(time, 3)
  assert.deepEqual(keys, ['2026-12-23', '2026-12-24', '2026-12-25'])
})

test('aggregateOverview sums contributors and keeps the top list ordered', () => {
  const rows = [
    { sessionId: 'a', chars: 10, messages: 1, turns: 2, activeTurns: 1, hanChars: 2, latinWords: 1 },
    { sessionId: 'b', chars: 30, messages: 2, turns: 4, activeTurns: 2, hanChars: 5, latinWords: 3 },
    { sessionId: 'c', chars: 0, messages: 0, turns: 5, activeTurns: 0, hanChars: 0, latinWords: 0 },
  ]
  const dailyMap = new Map([
    ['2026-12-24', { turns: 1, chars: 10, messages: 1, hours: Object.assign(new Array(24).fill(0), { 9: 1 }) }],
    ['2026-12-25', { turns: 2, chars: 30, messages: 2 }],
  ])
  const hours = new Array(24).fill(0)
  hours[9] = 3
  const result = aggregateOverview(rows, dailyMap, hours, { days: ['2026-12-24', '2026-12-25'], topN: 2 })
  assert.deepEqual(result.totals, { chars: 40, messages: 3, sessions: 2, turns: 6, activeTurns: 3, hanChars: 7, latinWords: 4 })
  assert.equal(result.averageCharsPerTurn, 40 / 3)
  assert.equal(result.averageCharsPerMessage, 40 / 3)
  const byDay = new Map(result.daily.map(entry => [entry.day, entry]))
  assert.equal(byDay.get('2026-12-24').turns, 1)
  assert.equal(byDay.get('2026-12-24').chars, 10)
  assert.equal(byDay.get('2026-12-24').hours[9], 1)
  assert.equal(byDay.get('2026-12-25').chars, 30)
  assert.equal(byDay.get('2026-12-25').messages, 2)
  assert.deepEqual(byDay.get('2026-12-25').sessions, [])
  assert.equal(byDay.get('2026-12-25').hourChars.filter(value => value > 0).length, 0)
  assert.equal(result.hours[9], 3)
  assert.deepEqual(result.sessions.map(row => row.sessionId), ['b', 'a'])
})

test('aggregateOverview fills missing days and hours with zeros', () => {
  const result = aggregateOverview([], new Map(), [], { days: ['2026-12-25'], topN: 5 })
  assert.deepEqual(result.totals, { chars: 0, messages: 0, sessions: 0, turns: 0, activeTurns: 0, hanChars: 0, latinWords: 0 })
  assert.equal(result.averageCharsPerTurn, 0)
  assert.equal(result.averageCharsPerMessage, 0)
  assert.equal(result.daily.length, 1)
  assert.equal(result.daily[0].day, '2026-12-25')
  assert.equal(result.daily[0].chars, 0)
  assert.equal(result.daily[0].hours.length, 24)
  assert.equal(result.daily[0].hourChars.length, 24)
  assert.deepEqual(result.daily[0].sessions, [])
  assert.equal(result.hours.length, 24)
  assert.ok(result.hours.every(value => value === 0))
})

test('OverviewScanner scans eligible sessions, aggregates turns, and skips subagents and migrations', async () => {
  const now = localTime(2026, 12, 25, 12)
  const day = localDayKey(now)
  const records = [
    { header: { id: 's1', createdAt: 1, isSeeded: false, cwd: '/w1' }, live: false, persisted: true, formatStatus: 'current' },
    { header: { id: 's2', createdAt: 1, isSeeded: false, cwd: '/w2' }, live: false, persisted: true, formatStatus: 'current' },
    { header: { id: 'sub', createdAt: 1, isSeeded: false, origin: 'subagent' }, live: false, persisted: true, formatStatus: 'current' },
    { header: { id: 'mig', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'migration-required' },
  ]
  const logs = new Map([
    ['s1', snapshotFor({ id: 's1', createdAt: 1, isSeeded: false, cwd: '/w1' }, [
      { type: 'turn/start', seq: 0, time: localTime(2026, 12, 25, 9) },
      { type: 'user/message', seq: 1, time: localTime(2026, 12, 25, 9, 1), data: { source: { kind: 'user' }, content: [{ type: 'text', text: '你好 world' }] } },
      { type: 'turn/start', seq: 2, time: localTime(2026, 12, 1, 10) },
    ])],
    ['s2', snapshotFor({ id: 's2', createdAt: 1, isSeeded: true, origin: 'side' }, [
      { type: 'user/message', seq: 0, time: localTime(2026, 12, 24), data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'seed' }] } },
      { type: 'turn/start', seq: 1, time: localTime(2026, 12, 25, 9) },
      { type: 'user/message', seq: 2, time: localTime(2026, 12, 25, 9, 2), data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'own' }] } },
    ], 1)],
    ['sub', snapshotFor({ id: 'sub', createdAt: 1, isSeeded: false, origin: 'subagent' }, [
      { type: 'turn/start', seq: 0, time: now },
      { type: 'user/message', seq: 1, time: now, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'task prompt' }] } },
    ])],
  ])
  const scanner = new OverviewScanner({
    listSessions: async () => records,
    readSession: async (id) => logs.get(id),
    readTitleSnapshots: async (ids) => ids.map(id => ({ sessionId: id, status: 'fulfilled', value: { session: { id }, title: { title: `Title ${id}` } } })),
    now: () => now,
    yieldNow: async () => {},
    concurrency: 2,
    topN: 10,
  })
  const snapshot = await scanner.start()
  assert.equal(snapshot.available, true)
  assert.equal(snapshot.scanning, false)
  assert.equal(snapshot.scanned, 2)
  assert.equal(snapshot.total, 2)
  assert.equal(snapshot.skipped, 1)
  assert.equal(snapshot.errors, 0)
  assert.equal(snapshot.totals.chars, 11)
  assert.equal(snapshot.totals.messages, 2)
  assert.equal(snapshot.totals.sessions, 2)
  assert.equal(snapshot.totals.turns, 3)
  assert.equal(snapshot.totals.activeTurns, 2)
  assert.equal(snapshot.totals.hanChars, 2)
  assert.equal(snapshot.totals.latinWords, 2)
  assert.equal(snapshot.averageCharsPerTurn, 5.5)
  const dayEntry = snapshot.daily.find(entry => entry.day === day)
  assert.equal(dayEntry.turns, 2)
  assert.equal(dayEntry.chars, 11)
  assert.equal(dayEntry.messages, 2)
  assert.equal(dayEntry.hours[9], 2)
  assert.equal(dayEntry.hourChars[9], 11)
  assert.equal(dayEntry.hanChars, 2)
  assert.equal(dayEntry.latinWords, 2)
  assert.deepEqual(dayEntry.sessions.map(row => [row.sessionId, row.chars, row.messages]), [
    ['s1', 8, 1],
    ['s2', 3, 1],
  ])
  assert.equal(snapshot.hours[9], 2)
  assert.equal(snapshot.hours[10], 1)
  assert.deepEqual(snapshot.sessions.map(row => [row.sessionId, row.title]), [['s1', 'Title s1'], ['s2', 'Title s2']])
})

test('OverviewScanner isolates read failures and continues', async () => {
  const now = localTime(2026, 12, 25, 12)
  const records = [
    { header: { id: 'ok', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' },
    { header: { id: 'bad', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' },
  ]
  const scanner = new OverviewScanner({
    listSessions: async () => records,
    readSession: async (id) => {
      if (id === 'bad') throw new Error('corrupt log')
      return snapshotFor({ id: 'ok', createdAt: 1, isSeeded: false }, [
        { type: 'turn/start', seq: 0, time: now },
        { type: 'user/message', seq: 1, time: now, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'abc' }] } },
      ])
    },
    now: () => now,
    yieldNow: async () => {},
  })
  const snapshot = await scanner.start()
  assert.equal(snapshot.errors, 1)
  assert.equal(snapshot.scanned, 2)
  assert.equal(snapshot.totals.chars, 3)
  assert.equal(snapshot.totals.messages, 1)
})

test('starting again cancels the earlier scan and does not publish its result', async () => {
  let gate
  let signalSeen
  let calls = 0
  const scanner = new OverviewScanner({
    listSessions: async (signal) => {
      calls += 1
      signalSeen = signal
      if (calls === 1) {
        await new Promise((resolve, reject) => {
          gate = { resolve, reject }
          signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true })
        })
      }
      return [{ header: { id: 's', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' }]
    },
    readSession: async () => snapshotFor({ id: 's', createdAt: 1, isSeeded: false }, [
      { type: 'turn/start', seq: 0, time: localTime(2026, 12, 25, 12) },
      { type: 'user/message', seq: 1, time: localTime(2026, 12, 25, 12, 1), data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'new' }] } },
    ]),
    now: () => localTime(2026, 12, 25, 12),
    yieldNow: async () => {},
  })
  const first = scanner.start()
  await new Promise(resolve => setTimeout(resolve, 0))
  const firstSignal = signalSeen
  assert.equal(firstSignal.aborted, false)
  const second = scanner.start(true)
  assert.equal(firstSignal.aborted, true)
  gate?.resolve()
  await first
  const snapshot = await second
  assert.equal(snapshot.totals.chars, 3)
  assert.equal(snapshot.scanning, false)
  scanner.dispose()
  assert.equal((await scanner.start()).available, false)
})

test('emptyOverview reports an unavailable snapshot and dispose aborts pending work', async () => {
  assert.equal(emptyOverview(false).available, false)
  let aborted = false
  const scanner = new OverviewScanner({
    listSessions: async (signal) => {
      signal.addEventListener('abort', () => { aborted = true })
      return await new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
      })
    },
    readSession: async () => { throw new Error('unused') },
    now: () => localTime(2026, 12, 25, 12),
  })
  const first = scanner.start()
  scanner.dispose()
  await first
  assert.equal(aborted, true)
  assert.equal(scanner.getSnapshot().available, false)
})

test('a whole-scan listing failure ends progress instead of leaving scanning stuck', async () => {
  const scanner = new OverviewScanner({
    listSessions: async () => { throw new Error('persistence offline') },
    readSession: async () => { throw new Error('unused') },
    now: () => localTime(2026, 12, 25, 12),
  })
  await assert.rejects(() => scanner.start(), /persistence offline/)
  const snapshot = scanner.getSnapshot()
  assert.equal(snapshot.scanning, false)
  assert.equal(snapshot.errors, 1)
  assert.equal(snapshot.scannedAt, localTime(2026, 12, 25, 12))
  scanner.dispose()
})

test('the overview cache reuses unchanged sessions and rereads changed or live ones', async () => {
  const now = localTime(2026, 12, 26, 12)
  const revisions = new Map([['s1', 'r1'], ['s2', 'r2']])
  const records = [
    { header: { id: 's1', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' },
    { header: { id: 's2', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' },
  ]
  const log = (id) => snapshotFor({ id, createdAt: 1, isSeeded: false }, [
    { type: 'turn/start', seq: 0, time: localTime(2026, 12, 26, 9) },
    {
      type: 'user/message', seq: 1, time: localTime(2026, 12, 26, 9, 1),
      data: { source: { kind: 'user' }, content: [{ type: 'text', text: `${id}abc` }] },
    },
  ])
  let stored
  let reads = []
  const cacheStore = {
    read: async () => stored,
    write: async (data) => { stored = data },
  }
  const makeScanner = (overrides = {}) => new OverviewScanner({
    listSessions: async () => records,
    readSession: async (id) => { reads.push(id); return log(id) },
    readTitleSnapshots: async (ids) => ids.map(id => ({
      sessionId: id,
      status: 'fulfilled',
      value: { session: { id }, title: { title: `T-${id}` } },
    })),
    listRevisions: async () => [...revisions].map(([id, revision]) => ({ id, revision })),
    cacheStore,
    now: () => now,
    yieldNow: async () => {},
    ...overrides,
  })

  const first = await makeScanner().start()
  assert.deepEqual(reads.slice().sort(), ['s1', 's2'])
  assert.equal(first.totals.messages, 2)
  assert.equal(first.totals.chars, 10)
  assert.deepEqual(Object.keys(stored.entries).sort(), ['s1', 's2'])
  assert.equal(stored.timezone, new Date(now).getTimezoneOffset())

  reads = []
  const second = await makeScanner().start()
  assert.deepEqual(reads, [])
  assert.equal(second.totals.chars, first.totals.chars)
  assert.equal(second.totals.messages, first.totals.messages)
  assert.deepEqual(second.hours, first.hours)
  assert.deepEqual(second.daily.map(day => day.chars), first.daily.map(day => day.chars))
  assert.deepEqual(second.sessions.map(row => row.title), first.sessions.map(row => row.title))

  revisions.set('s2', 'r2-changed')
  reads = []
  const third = await makeScanner().start()
  assert.deepEqual(reads, ['s2'])
  assert.equal(third.totals.messages, 2)

  records.push({ header: { id: 's3', createdAt: 1, isSeeded: false }, live: true, persisted: false })
  revisions.set('s3', 'r3')
  reads = []
  const fourth = await makeScanner().start()
  assert.deepEqual(reads, ['s3'])
})

test('a corrupt or timezone-shifted cache falls back to reading every session', async () => {
  const now = localTime(2026, 12, 26, 12)
  const records = [{ header: { id: 's1', createdAt: 1, isSeeded: false }, live: false, persisted: true, formatStatus: 'current' }]
  const revisions = [{ id: 's1', revision: 'r1' }]
  let stored = { version: 1, timezone: new Date(now).getTimezoneOffset() + 60, entries: {} }
  let reads = 0
  const scanner = new OverviewScanner({
    listSessions: async () => records,
    readSession: async (id) => {
      reads += 1
      return snapshotFor({ id, createdAt: 1, isSeeded: false }, [
        { type: 'turn/start', seq: 0, time: now },
        { type: 'user/message', seq: 1, time: now, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'abc' }] } },
      ])
    },
    listRevisions: async () => revisions,
    cacheStore: { read: async () => stored, write: async (data) => { stored = data } },
    now: () => now,
    yieldNow: async () => {},
  })
  const snapshot = await scanner.start()
  assert.equal(reads, 1)
  assert.equal(snapshot.totals.chars, 3)
  assert.equal(stored.timezone, new Date(now).getTimezoneOffset())
})
