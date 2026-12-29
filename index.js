/**
 * Host half of the human-input plugin.
 *
 * Registers the `humanInput` Session projection, one authenticated overview
 * route, and the live settings policy for the sidebar switch.
 */

import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { humanInputProjection } from './count.js'
import { OverviewScanner } from './overview.js'

/**
 * Candidate directories from which the Host's schemastery can be required.
 *
 * A linked local package lives outside the profile and holds no dependencies of
 * its own. The Host also runs without the directory variables the CLI sets, so
 * the composition roots are recovered from the process itself: the desktop
 * launch arguments name both the DSH installation and the profile, and Electron
 * exposes its resources directory. All candidates are tried; the first one
 * that resolves schemastery wins.
 * @returns directories to resolve from.
 */
function resolutionRoots() {
  const roots = []
  const add = (candidate) => {
    if (typeof candidate !== 'string' || candidate === '' || !isAbsolute(candidate)) return
    const value = resolve(candidate)
    if (!roots.includes(value)) roots.push(value)
  }
  const addWithParents = (value) => {
    if (typeof value !== 'string' || value === '') return
    let current = isAbsolute(value) ? resolve(value) : undefined
    if (current === undefined) return
    for (let depth = 0; depth < 8 && current !== dirname(current); depth += 1) {
      add(current)
      current = dirname(current)
    }
  }

  add(process.env.DSH_INSTALL_DIR)
  add(process.env.DSH_PROFILE_DIR)
  if (typeof process.resourcesPath === 'string' && process.resourcesPath !== '') {
    add(join(process.resourcesPath, 'app.asar', 'dsh'))
    add(join(process.resourcesPath, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh'))
    add(join(process.resourcesPath, 'app.asar.unpacked', 'dsh'))
    add(join(process.resourcesPath, 'dsh'))
  }
  add(process.cwd())
  addWithParents(process.execPath)
  addWithParents(process.argv[0])
  for (const argument of process.argv.slice(1)) {
    if (typeof argument !== 'string' || argument.startsWith('-')) continue
    if (argument.includes('/') || argument.includes('\\') || /^[A-Za-z]:/.test(argument)) {
      addWithParents(argument)
    }
  }
  return roots
}

/** Load the Host's own schemastery so a linked local directory needs no npm dependencies. */
function loadSchemastery() {
  const roots = resolutionRoots()
  for (const base of roots) {
    if (!existsSync(base)) continue
    try {
      const loaded = createRequire(join(base, 'package.json'))('@deepseek-ai/schemastery')
      const z = loaded?.default ?? loaded
      if (typeof z === 'function' && typeof z.object === 'function' && typeof z.boolean === 'function') return z
    } catch {
      // Try the next known resolution root.
    }
  }
  try {
    const loaded = createRequire(import.meta.url)('@deepseek-ai/schemastery')
    const z = loaded?.default ?? loaded
    if (typeof z === 'function' && typeof z.object === 'function' && typeof z.boolean === 'function') return z
  } catch {
    // Leave Config undefined on an installation we cannot locate.
  }
  return undefined
}

const z = loadSchemastery()

/** Resolve the DSH home the same way other plugins do: DSH_HOME, else ~/.dsh. */
function dshHome() {
  const value = process.env.DSH_HOME
  if (typeof value === 'string' && value.trim() !== '') return value
  return join(homedir(), '.dsh')
}

function overviewCachePath() {
  return join(dshHome(), 'storages', 'human-input', 'overview-cache.v1.json')
}

/**
 * Local incremental-scan cache. It stores per-session contributions keyed by
 * the persistence revision so an unchanged session never needs re-reading.
 * Read/write failures degrade to a full scan.
 */
const overviewCacheStore = {
  async read() {
    try {
      return JSON.parse(await readFile(overviewCachePath(), 'utf8'))
    } catch {
      return undefined
    }
  },
  async write(data) {
    const file = overviewCachePath()
    await mkdir(dirname(file), { recursive: true })
    const temp = file + '.tmp'
    await writeFile(temp, JSON.stringify(data), 'utf8')
    await rename(temp, file)
  },
}

/**
 * One live switch mirrored into the client's configuration card. The switch
 * hides the "My Input" sidebar entry and its panel; input counting itself
 * stays active.
 */
export const Config = z === undefined
  ? undefined
  : z.object({
      showSidebarEntry: z.boolean().default(true).volatile(),
    })

/**
 * Activate the plugin.
 * @param ctx - plugin Context.
 */
export function apply(ctx) {
  // The configuration card owns the form; suppress a generated settings page.
  if (Config !== undefined && ctx.fiber !== undefined) {
    ctx.inject(['settings'], (scope) => {
      scope.effect(() => {
        try {
          if (typeof scope.settings?.configure === 'function') {
            return scope.settings.configure({ auto: false }, ctx.fiber)
          }
        } catch (error) {
          scope.logger?.warn?.('human-input: settings policy failed', error)
        }
        return undefined
      }, 'human-input: custom settings page')
    })
  }

  ctx.inject(['sessionProjections'], (scope) => {
    let registration
    try {
      registration = scope.sessionProjections.register(humanInputProjection)
    } catch (error) {
      scope.logger?.warn?.('human-input: projection registration failed', error)
      return
    }
    Promise.resolve(registration).catch((error) => {
      scope.logger?.warn?.('human-input: projection activation failed', error)
    })
  })

  ctx.inject(['connection'], (scope) => {
    const connection = scope.connection
    if (connection === undefined || typeof connection.fetch?.register !== 'function') return

    /** @type {OverviewScanner | undefined} */
    let scanner
    let started = false
    const headers = { 'cache-control': 'no-store' }
    const reportFailure = (error) => {
      scope.logger?.warn?.('human-input: overview scan failed', error)
    }
    const query = () => {
      // Cordis exposes injected services on the scoped Context directly and
      // through get(); accept either so a read never depends on one accessor.
      const candidate = (typeof scope.get === 'function' ? scope.get('sessionQuery') : undefined) ?? scope.sessionQuery
      if (candidate === undefined || candidate === null) return undefined
      if (typeof candidate.listSessions !== 'function' || typeof candidate.readSession !== 'function') return undefined
      return candidate
    }
    const ensureScanner = () => {
      if (scanner !== undefined) return scanner
      const source = query()
      if (source === undefined) return undefined
      const persistence = (typeof scope.get === 'function' ? scope.get('sessionPersistence') : undefined) ?? scope.sessionPersistence
      const listRevisions = persistence !== undefined && persistence !== null && typeof persistence.list === 'function'
        ? async (signal) => {
          const snapshots = await persistence.list({ signal })
          const revisions = []
          for (const snapshot of Array.isArray(snapshots) ? snapshots : []) {
            const id = snapshot?.header?.id
            const revision = snapshot?.revision
            if (typeof id === 'string' && typeof revision === 'string' && revision !== '') {
              revisions.push({ id, revision })
            }
          }
          return revisions
        }
        : undefined
      scanner = new OverviewScanner({
        listSessions: source.listSessions.bind(source),
        readSession: source.readSession.bind(source),
        readTitleSnapshots: typeof source.readTitleSnapshots === 'function'
          ? source.readTitleSnapshots.bind(source)
          : undefined,
        listRevisions,
        cacheStore: overviewCacheStore,
      })
      return scanner
    }

    scope.effect(() => connection.fetch.register({
      path: '/api/human-input/overview',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const current = ensureScanner()
        if (current === undefined) {
          return Response.json({ available: false }, { headers })
        }
        let refresh = false
        try {
          const params = new URL(request.url, 'http://localhost').searchParams
          const value = params.get('refresh')
          refresh = value === '1' || value === 'true'
        } catch {
          // A malformed URL simply means no refresh.
        }
        if (refresh) {
          void current.start(true).catch(reportFailure)
        } else if (!started) {
          started = true
          void current.start().catch(reportFailure)
        }
        return Response.json(current.getSnapshot(), { headers })
      },
    }), 'human-input: overview route')

    scope.effect(() => () => {
      scanner?.dispose()
      scanner = undefined
      started = false
    }, 'human-input: overview scanner')
  })
}
