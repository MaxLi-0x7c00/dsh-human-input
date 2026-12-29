/**
 * Cross-session aggregation of human-authored input and turns.
 *
 * The scanner depends only on injected functions so it can be exercised with
 * fixture sessions without the Host runtime. It keeps a single in-memory
 * snapshot; callers poll `getSnapshot()` or await `start()`.
 */

import { foldSession, isEligibleSession, normalizeOffset } from './count.js'

export const DAILY_DAYS = 30
export const TOP_SESSIONS = 20

function pad(value) {
  return String(value).padStart(2, '0')
}

/**
 * Host-local calendar day key for one epoch timestamp.
 * @param time - epoch milliseconds.
 * @returns `YYYY-MM-DD` in the Host's local time zone.
 */
export function localDayKey(time) {
  const date = new Date(time)
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Host-local hour of one epoch timestamp.
 * @param time - epoch milliseconds.
 * @returns hour from 0 through 23.
 */
export function localHour(time) {
  return new Date(time).getHours()
}

/**
 * Ordered local day keys ending at `now`, covering `count` days.
 * @param now - epoch milliseconds of the final day.
 * @param count - number of days to include.
 * @returns oldest-to-newest day keys.
 */
export function recentDayKeys(now, count = DAILY_DAYS) {
  const date = new Date(now)
  const keys = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset, 12)
    keys.push(localDayKey(day.getTime()))
  }
  return keys
}

function emptyTotals() {
  return {
    chars: 0,
    messages: 0,
    sessions: 0,
    turns: 0,
    activeTurns: 0,
    hanChars: 0,
    latinWords: 0,
  }
}

/** Snapshot reported before the first scan and when no scanner is available. */
export function emptyOverview(available = true) {
  return {
    available,
    scanning: false,
    scanned: 0,
    total: 0,
    scannedAt: null,
    skipped: 0,
    errors: 0,
    totals: emptyTotals(),
    averageCharsPerTurn: 0,
    averageCharsPerMessage: 0,
    daily: [],
    hours: new Array(24).fill(0),
    sessions: [],
  }
}

/**
 * Pure aggregation over folded contributing sessions.
 *
 * Only sessions with at least one eligible human message contribute. Daily and
 * hourly turn buckets are already filtered to the requested window by the
 * caller; this function only sums them.
 * @param rows - per-session metrics.
 * @param dailyMap - day key → `{ turns, chars, messages }`.
 * @param hours - 24 hourly turn counts.
 * @param options - day order and top-list limit.
 * @returns overview totals and lists.
 */
export function aggregateOverview(rows, dailyMap, hours, options = {}) {
  const days = Array.isArray(options.days) ? options.days : []
  const topN = Number.isSafeInteger(options.topN) && options.topN >= 0 ? options.topN : TOP_SESSIONS
  const titles = options.titles instanceof Map ? options.titles : undefined
  const totals = emptyTotals()
  const contributors = []

  for (const row of rows) {
    if (row === null || typeof row !== 'object') continue
    if (!(typeof row.messages === 'number' && row.messages > 0)) continue
    totals.chars += row.chars
    totals.messages += row.messages
    totals.sessions += 1
    totals.turns += row.turns
    totals.activeTurns += row.activeTurns
    totals.hanChars += row.hanChars
    totals.latinWords += row.latinWords
    contributors.push(row)
  }

  const daily = days.map(day => {
    const bucket = dailyMap instanceof Map ? dailyMap.get(day) : dailyMap?.[day]
    const hourly = bucket?.hours
    const hourlyChars = bucket?.hourChars
    const daySessions = bucket?.sessions instanceof Map ? [...bucket.sessions.entries()] : []
    return {
      day,
      turns: bucket?.turns ?? 0,
      chars: bucket?.chars ?? 0,
      messages: bucket?.messages ?? 0,
      hanChars: bucket?.hanChars ?? 0,
      latinWords: bucket?.latinWords ?? 0,
      hours: Array.isArray(hourly) && hourly.length === 24
        ? hourly.map(value => (typeof value === 'number' && value > 0 ? value : 0))
        : new Array(24).fill(0),
      hourChars: Array.isArray(hourlyChars) && hourlyChars.length === 24
        ? hourlyChars.map(value => (typeof value === 'number' && value > 0 ? value : 0))
        : new Array(24).fill(0),
      sessions: daySessions
        .map(([sessionId, value]) => ({
          sessionId,
          title: titles?.get(sessionId),
          chars: typeof value?.chars === 'number' ? value.chars : 0,
          messages: typeof value?.messages === 'number' ? value.messages : 0,
        }))
        .sort((a, b) => String(a.sessionId).localeCompare(String(b.sessionId))),
    }
  })

  const hourly = Array.isArray(hours) && hours.length === 24
    ? hours.map(value => (typeof value === 'number' && value > 0 ? value : 0))
    : new Array(24).fill(0)

  const sessions = contributors
    .slice()
    .sort((a, b) => b.chars - a.chars
      || b.messages - a.messages
      || String(a.sessionId).localeCompare(String(b.sessionId)))
    .slice(0, topN)

  return {
    totals,
    averageCharsPerTurn: totals.activeTurns > 0 ? totals.chars / totals.activeTurns : 0,
    averageCharsPerMessage: totals.messages > 0 ? totals.chars / totals.messages : 0,
    daily,
    hours: hourly,
    sessions,
  }
}

function abortError() {
  const error = new Error('overview scan aborted')
  error.name = 'AbortError'
  return error
}

function isAbortError(error) {
  return error?.name === 'AbortError'
}

const CACHE_VERSION = 1

function isCount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isHoursArray(value) {
  return Array.isArray(value) && value.length === 24 && value.every(isCount)
}

/** Validate one cached Session contribution; an invalid entry is ignored. */
function sanitizeCacheEntry(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  if (typeof raw.rev !== 'string' || raw.rev === '') return undefined
  const title = typeof raw.title === 'string' && raw.title !== '' ? raw.title : null
  if (!isHoursArray(raw.hours)) return undefined
  const row = raw.row
  if (row === null || typeof row !== 'object' || Array.isArray(row)) return undefined
  if (!isCount(row.chars) || !isCount(row.messages) || !isCount(row.hanChars) || !isCount(row.latinWords)
    || !isCount(row.turns) || !isCount(row.activeTurns)) return undefined
  if (!(row.firstAt === null || isCount(row.firstAt)) || !(row.lastAt === null || isCount(row.lastAt))) return undefined
  if (!Array.isArray(raw.daily)) return undefined
  const daily = []
  for (const day of raw.daily) {
    if (day === null || typeof day !== 'object' || Array.isArray(day)) return undefined
    if (typeof day.day !== 'string' || day.day === '') return undefined
    if (!isCount(day.turns) || !isCount(day.chars) || !isCount(day.messages)
      || !isCount(day.hanChars) || !isCount(day.latinWords)) return undefined
    if (!isHoursArray(day.hours) || !isHoursArray(day.hourChars)) return undefined
    daily.push({
      day: day.day,
      turns: day.turns,
      chars: day.chars,
      messages: day.messages,
      hanChars: day.hanChars,
      latinWords: day.latinWords,
      hours: day.hours.slice(),
      hourChars: day.hourChars.slice(),
    })
  }
  return {
    rev: raw.rev,
    title,
    hours: raw.hours.slice(),
    row: {
      chars: row.chars,
      messages: row.messages,
      hanChars: row.hanChars,
      latinWords: row.latinWords,
      turns: row.turns,
      activeTurns: row.activeTurns,
      firstAt: row.firstAt,
      lastAt: row.lastAt,
    },
    daily,
  }
}

/**
 * Read the persisted overview cache. Version, timezone, and entry shape are
 * all checked; any mismatch drops the cache and falls back to a full scan.
 * @param raw - parsed cache document.
 * @param now - current epoch milliseconds.
 * @returns sessionId → contribution, or undefined when unusable.
 */
function parseOverviewCache(raw, now) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  if (raw.version !== CACHE_VERSION) return undefined
  if (raw.timezone !== new Date(now).getTimezoneOffset()) return undefined
  if (raw.entries === null || typeof raw.entries !== 'object' || Array.isArray(raw.entries)) return undefined
  const entries = new Map()
  for (const [sessionId, value] of Object.entries(raw.entries)) {
    const entry = sanitizeCacheEntry(value)
    if (entry !== undefined) entries.set(sessionId, entry)
  }
  return entries
}

/**
 * Background full-corpus scanner with a single latest snapshot.
 *
 * Each `start()` increments a generation. Starting again cancels the previous
 * scan, and only the current generation may publish a finished snapshot.
 */
export class OverviewScanner {
  /**
   * @param options - injected Host capabilities and clock.
   * @param options.listSessions - lists logical Session records.
   * @param options.readSession - reads one complete validated Session log.
   * @param options.readTitleSnapshots - optional batch title reader.
   * @param options.now - clock in epoch milliseconds.
   * @param options.yieldNow - yields to the Host event loop between Sessions.
   * @param options.concurrency - per-scan read concurrency.
   * @param options.topN - contributing Sessions returned in the top list.
   * @param options.dayKeyOf - day-key formatter; defaults to Host local time.
   * @param options.hourOf - hour formatter; defaults to Host local time.
   * @param options.listRevisions - optional persisted-session revision lister
   *   (`sessionPersistence.list()`); enables the incremental cache.
   * @param options.cacheStore - optional `{ read(), write(data) }` store for the
   *   incremental cache; without it every scan reads every Session.
   */
  constructor(options) {
    if (options === null || typeof options !== 'object') throw new TypeError('OverviewScanner requires options')
    if (typeof options.listSessions !== 'function') throw new TypeError('OverviewScanner requires listSessions')
    if (typeof options.readSession !== 'function') throw new TypeError('OverviewScanner requires readSession')
    this.deps = {
      listSessions: options.listSessions,
      readSession: options.readSession,
      readTitleSnapshots: typeof options.readTitleSnapshots === 'function' ? options.readTitleSnapshots : undefined,
      now: typeof options.now === 'function' ? options.now : () => Date.now(),
      yieldNow: typeof options.yieldNow === 'function' ? options.yieldNow : () => new Promise(resolve => setTimeout(resolve, 0)),
      concurrency: Number.isSafeInteger(options.concurrency) && options.concurrency > 0 ? options.concurrency : 4,
      topN: Number.isSafeInteger(options.topN) && options.topN >= 0 ? options.topN : TOP_SESSIONS,
      dayKeyOf: typeof options.dayKeyOf === 'function' ? options.dayKeyOf : localDayKey,
      hourOf: typeof options.hourOf === 'function' ? options.hourOf : localHour,
      listRevisions: typeof options.listRevisions === 'function' ? options.listRevisions : undefined,
      cacheStore: options.cacheStore !== null && typeof options.cacheStore === 'object'
        && typeof options.cacheStore.read === 'function' && typeof options.cacheStore.write === 'function'
        ? options.cacheStore
        : undefined,
    }
    this.snapshot = emptyOverview(true)
    this.generation = 0
    this.controller = undefined
    this.promise = undefined
    this.disposed = false
  }

  /** @returns latest immutable overview snapshot. */
  getSnapshot() {
    return this.snapshot
  }

  /**
   * Start or restart the scan.
   * @param refresh - cancel an in-flight scan and rescan from scratch.
   * @returns the running scan's completion promise.
   */
  start(refresh = false) {
    if (this.disposed) return Promise.resolve(emptyOverview(false))
    if (this.promise !== undefined && !refresh) return this.promise
    if (this.controller !== undefined) this.controller.abort()
    const generation = ++this.generation
    const controller = new AbortController()
    this.controller = controller
    this.snapshot = { ...emptyOverview(true), scanning: true }
    const task = this.scan(generation, controller.signal).catch(error => {
      if (isAbortError(error) || controller.signal.aborted || this.disposed || generation !== this.generation) {
        return this.snapshot
      }
      // A failed listing (or another whole-scan failure) must not leave the
      // scanner advertising progress forever. Publish a terminal snapshot and
      // still reject so callers can log the cause.
      this.snapshot = {
        ...this.snapshot,
        scanning: false,
        scannedAt: this.deps.now(),
        errors: this.snapshot.errors + 1,
      }
      throw error
    })
    this.promise = task
    void task.finally(() => {
      if (this.promise === task) this.promise = undefined
      if (this.controller === controller) this.controller = undefined
    }).catch(() => {})
    return task
  }

  /** Abort an in-flight scan and drop the cached result. */
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.generation += 1
    this.controller?.abort()
    this.controller = undefined
    this.promise = undefined
    this.snapshot = emptyOverview(false)
  }

  async scan(generation, signal) {
    const deps = this.deps
    const now = deps.now()
    const dayKeys = recentDayKeys(now, DAILY_DAYS)
    const daySet = new Set(dayKeys)
    const dailyMap = new Map(dayKeys.map(day => [day, {
      turns: 0,
      chars: 0,
      messages: 0,
      hanChars: 0,
      latinWords: 0,
      hours: new Array(24).fill(0),
      hourChars: new Array(24).fill(0),
      sessions: new Map(),
    }]))
    const hours = new Array(24).fill(0)

    const listed = await deps.listSessions(signal)
    if (signal.aborted || generation !== this.generation) throw abortError()
    const records = Array.isArray(listed) ? listed : []
    const candidates = []
    let skipped = 0
    for (const record of records) {
      const header = record?.header
      if (header === null || typeof header !== 'object' || typeof header.id !== 'string') continue
      if (!isEligibleSession(header)) continue
      if (record.formatStatus === 'migration-required') {
        skipped += 1
        continue
      }
      candidates.push(record)
    }

    const total = candidates.length
    const titles = new Map()
    const rows = []
    let scanned = 0
    let errors = 0
    let cursor = 0
    const publishProgress = () => {
      if (signal.aborted || generation !== this.generation) return
      this.snapshot = { ...this.snapshot, scanning: true, scanned, total, skipped, errors }
    }

    // Incremental cache: a persisted Session whose revision still matches the
    // stored contribution is reused without reading its log. Live Sessions and
    // logs whose revision changed are always read again.
    const revisions = new Map()
    let cacheActive = false
    let cacheEntries = new Map()
    if (deps.cacheStore !== undefined && deps.listRevisions !== undefined) {
      try {
        const listedRevisions = await deps.listRevisions(signal)
        if (Array.isArray(listedRevisions)) {
          for (const item of listedRevisions) {
            if (item !== null && typeof item === 'object'
              && typeof item.id === 'string' && typeof item.revision === 'string') {
              revisions.set(item.id, item.revision)
            }
          }
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) throw abortError()
      }
      if (revisions.size > 0) {
        cacheActive = true
        try {
          const parsed = parseOverviewCache(await deps.cacheStore.read(), now)
          if (parsed !== undefined) cacheEntries = parsed
        } catch {
          // An unreadable cache is treated as absent.
        }
      }
    }
    if (signal.aborted || generation !== this.generation) throw abortError()

    const fresh = []
    const entryBySession = new Map()
    if (cacheActive) {
      for (const record of candidates) {
        const sessionId = record.header.id
        const entry = cacheEntries.get(sessionId)
        const revision = revisions.get(sessionId)
        if (record.live === true || entry === undefined || revision === undefined || entry.rev !== revision) {
          fresh.push(record)
          continue
        }
        entryBySession.set(sessionId, entry)
        if (typeof entry.title === 'string') titles.set(sessionId, entry.title)
        if (entry.row.messages > 0) {
          rows.push({
            sessionId,
            title: titles.get(sessionId),
            cwd: typeof record.header.cwd === 'string' ? record.header.cwd : undefined,
            ...entry.row,
          })
        }
        for (const day of entry.daily) {
          if (!daySet.has(day.day)) continue
          const bucket = dailyMap.get(day.day)
          bucket.turns += day.turns
          bucket.chars += day.chars
          bucket.messages += day.messages
          bucket.hanChars += day.hanChars
          bucket.latinWords += day.latinWords
          for (let hour = 0; hour < 24; hour += 1) {
            bucket.hours[hour] += day.hours[hour]
            bucket.hourChars[hour] += day.hourChars[hour]
          }
          if (day.messages > 0) bucket.sessions.set(sessionId, { chars: day.chars, messages: day.messages })
        }
        for (let hour = 0; hour < 24; hour += 1) hours[hour] += entry.hours[hour]
        scanned += 1
        publishProgress()
      }
    } else {
      fresh.push(...candidates)
    }
    if (signal.aborted || generation !== this.generation) throw abortError()

    if (deps.readTitleSnapshots !== undefined && fresh.length > 0) {
      try {
        const results = await deps.readTitleSnapshots(fresh.map(record => record.header.id), signal)
        if (Array.isArray(results)) {
          for (const result of results) {
            if (result?.status !== 'fulfilled') continue
            const sessionId = result.sessionId ?? result.value?.session?.id
            const title = result.value?.title?.title
            if (typeof sessionId === 'string' && typeof title === 'string' && title !== '') {
              titles.set(sessionId, title)
            }
          }
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) throw abortError()
      }
    }
    if (signal.aborted || generation !== this.generation) throw abortError()

    const processRecord = async (record) => {
      const header = record.header
      const sessionId = header.id
      if (signal.aborted) throw abortError()
      try {
        const snapshot = await deps.readSession(sessionId)
        if (signal.aborted || generation !== this.generation) throw abortError()
        const sessionHeader = snapshot?.session ?? snapshot?.header ?? header
        const cut = normalizeOffset(snapshot?.inheritedEventCount)
        let turnCount = 0
        let messageCount = 0
        const localHours = new Array(24).fill(0)
        const localDaily = new Map()
        const localDayBucket = (day) => {
          let bucket = localDaily.get(day)
          if (bucket === undefined) {
            bucket = {
              turns: 0,
              chars: 0,
              messages: 0,
              hanChars: 0,
              latinWords: 0,
              hours: new Array(24).fill(0),
              hourChars: new Array(24).fill(0),
            }
            localDaily.set(day, bucket)
          }
          return bucket
        }
        const state = foldSession(
          { session: sessionHeader, inheritedEventCount: cut, events: snapshot?.events ?? [] },
          {
            onTurn: (time) => {
              turnCount += 1
              if (!(typeof time === 'number' && Number.isFinite(time) && time >= 0)) return
              const day = deps.dayKeyOf(time)
              const hour = deps.hourOf(time)
              if (daySet.has(day)) {
                const bucket = dailyMap.get(day)
                bucket.turns += 1
                if (Number.isSafeInteger(hour) && hour >= 0 && hour < 24) bucket.hours[hour] += 1
                const local = localDayBucket(day)
                local.turns += 1
                if (Number.isSafeInteger(hour) && hour >= 0 && hour < 24) local.hours[hour] += 1
              }
              if (Number.isSafeInteger(hour) && hour >= 0 && hour < 24) {
                hours[hour] += 1
                localHours[hour] += 1
              }
            },
            onHuman: (time, chars, measured) => {
              messageCount += 1
              if (!(typeof time === 'number' && Number.isFinite(time) && time >= 0)) return
              const day = deps.dayKeyOf(time)
              if (!daySet.has(day)) return
              const bucket = dailyMap.get(day)
              bucket.chars += chars
              bucket.messages += 1
              bucket.hanChars += Number.isFinite(measured?.hanChars) ? measured.hanChars : 0
              bucket.latinWords += Number.isFinite(measured?.latinWords) ? measured.latinWords : 0
              const hour = deps.hourOf(time)
              if (Number.isSafeInteger(hour) && hour >= 0 && hour < 24) bucket.hourChars[hour] += chars
              const sessionBucket = bucket.sessions.get(sessionId) ?? { chars: 0, messages: 0 }
              sessionBucket.chars += chars
              sessionBucket.messages += 1
              bucket.sessions.set(sessionId, sessionBucket)
              const local = localDayBucket(day)
              local.chars += chars
              local.messages += 1
              local.hanChars += Number.isFinite(measured?.hanChars) ? measured.hanChars : 0
              local.latinWords += Number.isFinite(measured?.latinWords) ? measured.latinWords : 0
              if (Number.isSafeInteger(hour) && hour >= 0 && hour < 24) local.hourChars[hour] += chars
            },
          },
        )
        if (state.eligible === true && state.messages > 0) {
          rows.push({
            sessionId,
            title: titles.get(sessionId),
            cwd: typeof sessionHeader?.cwd === 'string' ? sessionHeader.cwd : undefined,
            chars: state.chars,
            messages: state.messages,
            hanChars: state.hanChars,
            latinWords: state.latinWords,
            turns: state.turns,
            activeTurns: state.activeTurns,
            firstAt: state.firstAt,
            lastAt: state.lastAt,
          })
        }
        if (cacheActive && record.live !== true) {
          const revision = revisions.get(sessionId)
          if (typeof revision === 'string') {
            entryBySession.set(sessionId, {
              rev: revision,
              title: typeof titles.get(sessionId) === 'string' ? titles.get(sessionId) : null,
              hours: localHours,
              row: {
                chars: state.chars,
                messages: state.messages,
                hanChars: state.hanChars,
                latinWords: state.latinWords,
                turns: state.turns,
                activeTurns: state.activeTurns,
                firstAt: state.firstAt,
                lastAt: state.lastAt,
              },
              daily: [...localDaily.entries()].map(([day, bucket]) => ({ day, ...bucket })),
            })
          }
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) throw abortError()
        errors += 1
      } finally {
        if (!signal.aborted && generation === this.generation) {
          scanned += 1
          publishProgress()
        }
      }
    }

    const worker = async () => {
      for (;;) {
        if (signal.aborted || generation !== this.generation) throw abortError()
        const index = cursor
        cursor += 1
        if (index >= fresh.length) return
        await processRecord(fresh[index])
        await deps.yieldNow()
      }
    }

    const workers = []
    const workerCount = Math.min(deps.concurrency, Math.max(fresh.length, 1))
    for (let index = 0; index < workerCount; index += 1) workers.push(worker())
    try {
      await Promise.all(workers)
    } catch (error) {
      if (isAbortError(error) || signal.aborted || generation !== this.generation) throw abortError()
      throw error
    }
    if (signal.aborted || generation !== this.generation) throw abortError()

    if (cacheActive) {
      const entries = {}
      for (const [sessionId, entry] of entryBySession) {
        entries[sessionId] = {
          ...entry,
          daily: entry.daily.filter(day => daySet.has(day.day)),
        }
      }
      try {
        await deps.cacheStore.write({
          version: CACHE_VERSION,
          timezone: new Date(now).getTimezoneOffset(),
          entries,
        })
      } catch {
        // A cache write failure never fails the scan.
      }
      if (signal.aborted || generation !== this.generation) throw abortError()
    }

    const aggregated = aggregateOverview(rows, dailyMap, hours, { days: dayKeys, topN: deps.topN, titles })
    this.snapshot = {
      available: true,
      scanning: false,
      scanned: total,
      total,
      scannedAt: deps.now(),
      skipped,
      errors,
      ...aggregated,
    }
    return this.snapshot
  }
}
