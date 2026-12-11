/**
 * @swipa5fox/dsh-plugin-market host entry.
 *
 * Mounts three HTTP routes under `/swipa5fox-market/` once the profile composes
 * the `webServer` service, and delegates the actual market work to the standalone
 * helper `market-core.mjs` (catalog fetch + cache, profile inventory, pnpm install).
 *
 * WHY HTTP AND NOT A REMOTE NAMESPACE: `ctx.remote.<ns>` methods come from DSH's
 * generated Typert pipeline, so a locally authored plugin cannot register one by
 * hand. The webserver's named-route registry is a public service and is the
 * supported way for a plugin to expose host behaviour to its own browser half.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, openSync, closeSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

export const name = '@swipa5fox/dsh-plugin-market'

const HERE = dirname(fileURLToPath(import.meta.url))
const HELPER_PATH = join(HERE, 'market-core.mjs')
const SCRIPT_NAME = 'market-core.mjs'
const MARKER = '__MARKET_JSON__'
const ROUTE_LIST = '/swipa5fox-market/list'
const ROUTE_INSTALL = '/swipa5fox-market/install'
const ROUTE_RELOAD = '/swipa5fox-market/reload'
const ROUTE_BUSY = '/swipa5fox-market/busy'
const ROUTE_UNINSTALL = '/swipa5fox-market/uninstall'
// This plugin's own package name. Removing it is legal but final for this UI, so the
// route flags it instead of pretending nothing special happened.
const SELF_NAME = '@swipa5fox/dsh-plugin-market'

// The helper's own revalidation interval (market-core.mjs REVALIDATE_MS). Skipping the
// helper is only sound when the helper would itself have decided the cache is fresh,
// so the two numbers must agree.
//
// This is NOT how long the data may be stale for the user: the catalog is served from
// disk instantly, and this only decides when we ask the cloud edge whether it moved.
// A 304 keeps the bytes and bumps `checkedAt`, so a re-check costs a few hundred bytes.
const CATALOG_REVALIDATE_MS = 15 * 60 * 1000
// The inventory changes only when the profile's manifest or node_modules does, and
// re-reading it costs a process spawn per request. Short enough that a change made
// outside the UI shows up almost at once; an install invalidates it outright.
const INSTALLED_TTL_MS = 5000

// Distinguishes concurrent helper runs' capture files.
let seqRun = 0
let installInProgress = false
let reloadInProgress = false
let removeInProgress = false

// Memoises the helper-sync check. The key carries the shipped file's size and mtime,
// so a long-lived process verifies the state-dir copy once instead of reading two
// 13 KB files on every run — and still notices a helper that has been replaced.
let helperMemo = { key: '', env: null }

let runtime = {
  profile: process.env.DSH_PROFILE || 'web',
  packageManager: null,
}

function configureRuntime (ctx) {
  const profileContext = typeof ctx.get === 'function' ? ctx.get('profileContext') : null
  if (!profileContext || typeof profileContext !== 'object') return
  if (typeof profileContext.name === 'string' && profileContext.name !== '') runtime.profile = profileContext.name
  const manager = profileContext.packageManager
  if (manager && typeof manager === 'object' && typeof manager.command === 'string' && manager.command !== '') {
    runtime.packageManager = {
      command: manager.command,
      args: Array.isArray(manager.args) ? manager.args.slice() : [],
      env: manager.env && typeof manager.env === 'object' ? Object.assign({}, manager.env) : {},
    }
  }
}

const profileName = () => runtime.profile

function helperEnvironment () {
  const env = Object.assign({}, process.env, { DSH_PROFILE: profileName() })
  // The helper is launched with process.execPath. Inside the Desktop host that path is
  // the Electron binary, and it only behaves as Node while ELECTRON_RUN_AS_NODE is set:
  // without it Windows opens a second application window instead of running the script.
  // The host normally inherits the flag, but a host embedded in the GUI main process
  // does not, so state it explicitly.
  if (process.versions.electron !== undefined) env.ELECTRON_RUN_AS_NODE = '1'
  const manager = runtime.packageManager
  if (manager) {
    env.DSH_PACKAGE_MANAGER_COMMAND = manager.command
    env.DSH_PACKAGE_MANAGER_ARGS = JSON.stringify(manager.args)
    env.DSH_PACKAGE_MANAGER_ENV = JSON.stringify(manager.env)
  } else {
    delete env.DSH_PACKAGE_MANAGER_COMMAND
    delete env.DSH_PACKAGE_MANAGER_ARGS
    delete env.DSH_PACKAGE_MANAGER_ENV
  }
  return env
}

const home = () => process.env.DSH_HOME || join(homedir(), '.dsh')
const stateDir = () => process.env.DSH_MARKET_DIR || join(home(), '.dsh-plugin-market')

function sendJson (response, status, body) {
  const text = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  })
  response.end(text)
}

function readBody (request) {
  return new Promise((resolve) => {
    const chunks = []
    let total = 0
    request.on('data', (chunk) => {
      total += chunk.length
      if (total > 64 * 1024) {
        resolve('')
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', () => resolve(''))
  })
}

/** The helper is the source of truth; copy it into the state dir so a state-dir
 *  run is always the same file this package ships. */
function ensureHelper () {
  const dir = stateDir()
  const target = join(dir, SCRIPT_NAME)
  let srcKey = ''
  try {
    const st = statSync(HELPER_PATH)
    srcKey = String(st.size) + ':' + String(st.mtimeMs)
  } catch (e) {
    srcKey = ''
  }
  const key = dir + '|' + srcKey
  if (helperMemo.key === key && helperMemo.env !== null) return helperMemo.env
  try {
    if (!existsSync(target) || readFileSync(target, 'utf8') !== readFileSync(HELPER_PATH, 'utf8')) {
      mkdirSync(dir, { recursive: true })
      writeFileSync(target, readFileSync(HELPER_PATH, 'utf8'))
    }
    const env = { ok: true, script: target, cwd: dir }
    helperMemo = { key, env }
    return env
  } catch (e) {
    // Fall back to running the shipped copy in place. Deliberately NOT memoised: a
    // transient failure to write the state dir must not pin the degraded path.
    if (existsSync(HELPER_PATH)) return { ok: true, script: HELPER_PATH, cwd: HERE }
    return { ok: false, why: e && e.message ? e.message : 'helper unavailable' }
  }
}

/** Run the helper and return its last marker line as an object. */
function runHelper (args, timeoutMs) {
  return new Promise((resolve) => {
    const env = ensureHelper()
    if (!env.ok) {
      resolve({ ok: false, message: '市场辅助脚本不可用：' + env.why })
      return
    }

    // Capture the helper's output through FILE DESCRIPTORS, not pipes:
    //   - pipes are denied outright in DSH's confined sandbox modes, and a plain
    //     pipe can also deadlock once the buffer fills;
    //   - routing through a shell instead would let the install spec — which comes
    //     from a remote catalog — inject commands.
    const runDir = join(env.cwd, '.runs')
    seqRun += 1
    const tag = Date.now().toString(36) + '-' + seqRun
    const outPath = join(runDir, tag + '.out')
    const errPath = join(runDir, tag + '.err')
    let ofd = 0
    let efd = 0
    try {
      mkdirSync(runDir, { recursive: true })
      ofd = openSync(outPath, 'w')
      efd = openSync(errPath, 'w')
    } catch (e) {
      if (ofd !== 0) closeSync(ofd)
      if (efd !== 0) closeSync(efd)
      resolve({ ok: false, message: '无法创建辅助脚本运行目录：' + (e && e.message) })
      return
    }

    const readFile = (p) => { try { return readFileSync(p, 'utf8') } catch (e) { return '' } }
    const cleanup = () => {
      try { rmSync(outPath, { force: true }) } catch (e) { /* best effort */ }
      try { rmSync(errPath, { force: true }) } catch (e) { /* best effort */ }
    }

    let child
    try {
      child = spawn(process.execPath, [env.script].concat(args), {
        cwd: env.cwd,
        stdio: ['ignore', ofd, efd],
        env: helperEnvironment(),
        // Windows only: a GUI parent gives a child console program a window unless
        // this is set, and the helper's own children (git, node-gyp) would flash one.
        windowsHide: true,
      })
    } catch (e) {
      closeSync(ofd)
      closeSync(efd)
      cleanup()
      resolve({ ok: false, message: '无法启动辅助脚本：' + (e && e.message) })
      return
    }
    // The child holds its own descriptors; the parent's are done once spawned.
    closeSync(ofd)
    closeSync(efd)

    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      cleanup()
      resolve(value)
    }
    const timer = setTimeout(() => {
      try { child.kill() } catch (e) { /* already gone */ }
      finish({
        ok: false,
        message: '辅助脚本超时（' + Math.round(timeoutMs / 1000) + ' 秒）',
        stderr: readFile(errPath).slice(-2000),
      })
    }, timeoutMs)

    child.on('error', (e) => finish({ ok: false, message: '辅助脚本执行失败：' + (e && e.message) }))
    child.on('close', (code) => {
      const out = readFile(outPath)
      const err = readFile(errPath)
      const lines = out.split('\n')
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        const at = lines[i].indexOf(MARKER)
        if (at < 0) continue
        try {
          finish(Object.assign({ exitCode: code }, JSON.parse(lines[i].slice(at + MARKER.length).trim())))
        } catch (e) {
          finish({ ok: false, message: '辅助脚本输出无法解析', stdout: out.slice(-2000), stderr: err.slice(-2000) })
        }
        return
      }
      // The exit code must travel with the result. `install` never prints a marker,
      // so a SUCCESSFUL install lands here with code 0 — and the install route's
      // success test is `result.ok === true || result.exitCode === 0`. Drop the field
      // and every install, successful or not, reports as a failure.
      finish({
        ok: false,
        exitCode: code,
        message: '辅助脚本没有输出结果行（退出码 ' + String(code) + '）',
        stdout: out.slice(-2000),
        stderr: err.slice(-2000),
      })
    })
  })
}

// Parsed catalog, memoised on the file's size+mtime key. Re-reading and re-parsing
// the ~2.6 MB file on every request was ~27 ms of the ~315 ms a request cost.
let catalogMemo = { key: '', data: null }
let catalogRefresh = null

function startCatalogRefresh () {
  if (catalogRefresh !== null) return catalogRefresh
  catalogRefresh = runHelper(['catalog'], 420000).finally(() => { catalogRefresh = null })
  return catalogRefresh
}

/**
 * Read the cached catalog. The helper writes it; the host serves it.
 * @returns {{ok: true, data: object, key: string} | {ok: false, message: string}}
 */
function readCatalog () {
  const path = join(stateDir(), 'catalog.json')
  let key
  try {
    const st = statSync(path)
    key = String(st.size) + ':' + String(st.mtimeMs)
  } catch (e) {
    return { ok: false, message: '无法读取目录缓存：' + (e && e.message ? e.message : 'unknown') }
  }
  if (catalogMemo.key === key && catalogMemo.data !== null) return { ok: true, data: catalogMemo.data, key }
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'))
    if (!data || !Array.isArray(data.plugins)) return { ok: false, message: 'catalog.json 形状异常' }
    catalogMemo = { key, data }
    return { ok: true, data, key }
  } catch (e) {
    return { ok: false, message: '无法读取目录缓存：' + (e && e.message ? e.message : 'unknown') }
  }
}

/**
 * The sidecar the helper writes next to the catalog: cloud source, ETag and the time of
 * the last successful check. It is tiny, so reading it per request is free.
 */
function readCatalogMeta () {
  try {
    const meta = JSON.parse(readFileSync(join(stateDir(), 'catalog.meta.json'), 'utf8'))
    return meta && typeof meta === 'object' ? meta : null
  } catch (e) {
    return null
  }
}

/** When the cloud copy was last verified, falling back to when it was downloaded. */
function catalogCheckedAt (data) {
  const meta = readCatalogMeta()
  const checked = meta && meta.checkedAt ? numOf(meta.checkedAt) : 0
  return checked > 0 ? checked : numOf(data && data.fetchedAt)
}

/** What the helper would have reported for a cache hit, without spawning it. */
function cachedSummary (data) {
  const meta = readCatalogMeta()
  return {
    ok: true,
    source: textOf((meta && meta.source) || 'local'),
    fromCache: true,
    fetchedAt: numOf(data.fetchedAt),
    checkedAt: catalogCheckedAt(data),
    updated: textOf(data.updated),
    count: (data.plugins || []).length,
    note: '',
    tried: [],
  }
}

const textOf = (v) => (v === null || v === undefined ? '' : typeof v === 'string' ? v : String(v))
const numOf = (v) => (typeof v === 'number' && isFinite(v) ? v : 0)
const safeSort = (v) => (['downloads', 'trend', 'name', 'added'].indexOf(textOf(v)) >= 0 ? textOf(v) : 'stars')
const safeOnly = (v) => (['installed', 'notinstalled', 'updatable'].indexOf(textOf(v)) >= 0 ? textOf(v) : 'all')

/**
 * Snapshot history, so 「趋势」 can mean something.
 *
 * The catalog only ever carries today's numbers: a 30-day npm download sum and a
 * cumulative star count. Neither says whether a plugin is going up or down, and a
 * single number cannot tell a real launch from a spike. So every time the catalog
 * changes we append one point per plugin and keep the series here.
 *
 * The file lives next to the catalog cache (STATE_DIR), grows only when a number
 * actually moved, and holds at most HISTORY_MAX_POINTS points per plugin. It is
 * derived data: deleting it costs the trend ranking its baseline and nothing else.
 */
const HISTORY_FILE = 'history.json'
const HISTORY_DAYS = 120
const HISTORY_MAX_POINTS = 40
const TREND_DAYS = 7
const TREND_MIN_DAYS = 1
// A flag means "grew much faster than its own size suggests", not "grew a lot":
// a 100k-star repo adding 300 stars in a week is ordinary, a 40-star repo adding
// 40 is not. Each signal therefore needs an absolute floor *and* a share of the
// baseline, and the window has to be at least two days — a single refresh diff is
// mostly catalog jitter.
const SPIKE_STAR_MIN = 25
const SPIKE_STAR_SHARE = 0.15
const SPIKE_DL_MIN = 300
const SPIKE_DL_SHARE = 0.25
const SPIKE_MIN_DAYS = 2

let historyMemo = { key: '', at: 0, points: null }

function readHistory () {
  try {
    const raw = JSON.parse(readFileSync(join(stateDir(), HISTORY_FILE), 'utf8'))
    if (raw && raw.points && typeof raw.points === 'object') return raw.points
  } catch (e) {
  }
  return {}
}

/**
 * Append today's numbers for every catalog row whose numbers moved since the last
 * point, then hand back the series. Runs once per catalog version, not per request.
 *
 * @param catalogKey - memo key of the catalog the numbers came from.
 * @param data - a parsed catalog.json.
 */
function historyFor (catalogKey, data) {
  if (historyMemo.key === catalogKey && historyMemo.points !== null) return historyMemo.points
  const points = readHistory()
  const now = Date.now()
  const cutoff = now - HISTORY_DAYS * 86400000
  let changed = false
  for (const plugin of data.plugins) {
    const url = textOf(plugin.url)
    if (url === '') continue
    const downloads = numOf(plugin.downloads)
    const stars = numOf(plugin.stars)
    const series = Array.isArray(points[url]) ? points[url] : []
    const last = series.length === 0 ? null : series[series.length - 1]
    if (last !== null && last[1] === downloads && last[2] === stars) { points[url] = series; continue }
    series.push([now, downloads, stars])
    if (series.length > HISTORY_MAX_POINTS) series.splice(0, series.length - HISTORY_MAX_POINTS)
    points[url] = series
    changed = true
  }
  if (changed) {
    for (const url of Object.keys(points)) {
      const series = points[url]
      if (!Array.isArray(series)) { delete points[url]; continue }
      const kept = series.filter((p) => Array.isArray(p) && p[0] >= cutoff)
      if (kept.length === 0) delete points[url]
      else points[url] = kept
    }
    try {
      const file = join(stateDir(), HISTORY_FILE)
      writeFileSync(file, JSON.stringify({ version: 1, points }), 'utf8')
    } catch (e) {
      // A read-only state dir costs the trend ranking its history, nothing else.
    }
  }
  historyMemo = { key: catalogKey, at: now, points }
  return points
}

/**
 * How a plugin moved over the last week.
 *
 * The baseline is the newest point at least TREND_DAYS old; before a week of
 * history exists the newest point at least a day old stands in, with `days`
 * reporting the shorter window so the UI can say so instead of lying.
 *
 * @returns {{ready: boolean, days: number, downloads: number, stars: number}}
 */
function trendOf (points, url, now) {
  const series = points[url]
  if (!Array.isArray(series) || series.length < 2) return { ready: false, days: 0, downloads: 0, stars: 0 }
  const current = series[series.length - 1]
  let baseline = null
  for (const point of series) {
    if (point[0] <= now - TREND_DAYS * 86400000) baseline = point
  }
  if (baseline === null) {
    for (const point of series) {
      if (point[0] <= now - TREND_MIN_DAYS * 86400000) baseline = point
    }
  }
  if (baseline === null) return { ready: false, days: 0, downloads: 0, stars: 0 }
  const days = Math.max(1, Math.round((current[0] - baseline[0]) / 86400000))
  return { ready: true, days, downloads: current[1] - baseline[1], stars: current[2] - baseline[2] }
}

/**
 * Why a plugin is worth a second look, or an empty list.
 *
 * `spike-both` is the one that matters: stars and downloads rose together and by
 * a lot. Growth in downloads alone is ordinary adoption and is not flagged.
 * `stars-only` is the opposite shape — attention without installs — and is the
 * common fingerprint of a star drive.
 *
 * @returns {string[]}
 */
function flagsOf (trend, row) {
  if (trend.ready !== true || trend.days < SPIKE_MIN_DAYS) return []
  const baseStars = Math.max(0, numOf(row.stars) - trend.stars)
  const baseDl = Math.max(1, numOf(row.downloads) - trend.downloads)
  const starsHot = trend.stars >= SPIKE_STAR_MIN && trend.stars >= baseStars * SPIKE_STAR_SHARE
  const downloadsHot = trend.downloads >= SPIKE_DL_MIN && trend.downloads >= baseDl * SPIKE_DL_SHARE
  if (starsHot && downloadsHot) return ['spike-both']
  if (starsHot) return ['stars-only']
  return []
}

/**
 * A version as its numeric segments plus its prerelease identifiers, or null when
 * the string is not a version at all.
 * @returns {{parts: number[], pre: string[]} | null}
 */
function versionParts (value) {
  const text = textOf(value).trim()
  const m = /^[~^=v]*\s*(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(text)
  if (m === null) return null
  const parts = m[1].split('.').map((n) => Number(n))
  while (parts.length < 3) parts.push(0)
  return { parts, pre: m[2] === undefined ? [] : m[2].split('.') }
}

/** Semver's prerelease rule: identifiers compare pairwise (numeric as numbers,
 *  alphanumeric as strings), and a release outranks any prerelease of itself. */
function comparePre (a, b) {
  if (a.length === 0 && b.length === 0) return 0
  if (a.length === 0) return 1
  if (b.length === 0) return -1
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i]
    const y = b[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    const nx = /^\d+$/.test(x)
    const ny = /^\d+$/.test(y)
    if (nx && ny) {
      if (Number(x) !== Number(y)) return Number(x) - Number(y)
    } else if (nx !== ny) {
      return nx ? -1 : 1
    } else if (x !== y) {
      return x < y ? -1 : 1
    }
  }
  return 0
}

/**
 * Is the catalog's version newer than what the profile has?
 *
 * Both sides come from data we do not control, so an unreadable version is
 * reported as 'unknown' rather than assumed up to date — the UI counts those
 * separately instead of silently claiming there is nothing to do.
 *
 * @returns {'update' | 'latest' | 'unknown'}
 */
function updateState (installed, candidate) {
  const a = versionParts(installed)
  const b = versionParts(candidate)
  if (a === null || b === null) return 'unknown'
  for (let i = 0; i < 3; i += 1) {
    if (a.parts[i] !== b.parts[i]) return b.parts[i] > a.parts[i] ? 'update' : 'latest'
  }
  const c = comparePre(a.pre, b.pre)
  return c < 0 ? 'update' : 'latest'
}

/**
 * Reject callers that are not this page.
 *
 * WHY THE PLUGIN GUARDS ITS OWN ROUTES: DSH's browser-trust fence wraps only the
 * channels registered through the connection service, i.e. paths under `/api`. A
 * route registered straight on `webServer` gets none of it — and `POST /install`
 * runs pnpm with a spec taken from a remote catalog, so without this any page the
 * user happens to have open could trigger a real install.
 *
 * `Sec-Fetch-Site: cross-site` is what a browser sends with another site's fetch.
 * The Origin/Host comparison catches what that header does not: older browsers, and
 * a different local port — which is same-site but not same-origin.
 *
 * @returns a reason to refuse, or '' to proceed.
 */
function foreignCaller (request) {
  const headers = request.headers === undefined ? {} : request.headers
  if (textOf(headers['sec-fetch-site']) === 'cross-site') return 'Sec-Fetch-Site: cross-site'
  const origin = textOf(headers.origin)
  if (origin === '') return ''
  let host = ''
  try {
    host = new URL(origin).host
  } catch (e) {
    return 'Origin 无法解析：' + origin
  }
  const self = textOf(headers.host)
  if (self !== '' && host !== self) return 'Origin ' + host + ' 与本机 ' + self + ' 不符'
  return ''
}

/** The install route accepts JSON only. A cross-origin page cannot send this
 *  content type without a preflight, and this server answers no preflight. */
function isJsonRequest (request) {
  const headers = request.headers === undefined ? {} : request.headers
  return textOf(headers['content-type']).toLowerCase().indexOf('application/json') === 0
}

function safeSpec (install) {
  const m = /^dsh\s+plugin(?:\s+--profile\s+[A-Za-z0-9._-]+)?\s+add\s+([^\s].{0,299})$/.exec(textOf(install).trim())
  if (m === null) return null
  // One layer of shell quoting is stripped before validation. A Windows path has
  // spaces, so the command a user copies out of a README or a terminal usually
  // arrives as `add "file:D:/My App/plugin"`; keeping the quotes would hand pnpm a
  // package literally named `plugin"` instead of a path, which is how a profile ends
  // up with a broken dependency key.
  const spec = unquote(m[1].trim())
  if (spec === '' || spec.length > 300 || spec.indexOf('..') >= 0) return null
  // The spec is handed to pnpm as ONE argv element, never through a shell — so the
  // injection to refuse here is not shell metacharacters but a leading dash, which
  // pnpm would read as an OPTION (--global, --config.*, -C, --dir …). The catalog is
  // remote data; nothing in it has any business starting with '-'.
  if (spec.slice(0, 1) === '-') return null
  return spec
}

/** Strip one matched pair of surrounding quotes; anything else is returned as-is. */
function unquote (value) {
  const s = textOf(value)
  for (const quote of ['"', "'"]) {
    if (s.length >= 2 && s.slice(0, 1) === quote && s.slice(-1) === quote) return s.slice(1, -1).trim()
  }
  return s
}

// A dependency name, not a spec: no version, no range, no path, no leading dash.
// Removal is the one route whose argument reaches pnpm as a package to take away, so
// the shape is pinned here as well as in the helper — the two never disagree.
const NAME_RE = /^(@[a-z0-9._~-]+\/[a-z0-9._~-]+|[a-z0-9._~-]+)$/i

function safeName (value) {
  const name = textOf(value).trim()
  if (name === '' || name.length > 214 || !NAME_RE.test(name)) return ''
  return name
}

function safeInt (v, fallback, min, max) {
  const n = Number(v)
  if (!isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.floor(n)))
}

/** Read the profile's install snapshot the helper wrote. */
function readInstalled () {
  try {
    const snapshot = JSON.parse(readFileSync(join(stateDir(), 'installed', encodeURIComponent(profileName()) + '.json'), 'utf8'))
    return snapshot && snapshot.profile === profileName() ? snapshot : null
  } catch (e) {
    return null
  }
}

function repoOf (url) {
  const m = /github\.com\/([^/]+)\/([^/#?]+)/i.exec(textOf(url))
  return m === null ? '' : (m[1] + '/' + m[2]).replace(/\.git$/i, '')
}

/**
 * One catalog entry with its install command already parsed. The regexes used to run
 * per entry per request (3,627 × 2); they now run once per catalog version.
 */
function prepareRow (p, catMap) {
  const install = textOf(p.install)
  const m = /^dsh\s+plugin(?:\s+--profile\s+\S+)?\s+add\s+(.+)$/.exec(install)
  const spec = m === null ? '' : m[1].trim()
  const g = spec === '' ? null : /^(?:github:)?([^/]+\/[^/#?]+)$/i.exec(spec)
  const category = textOf(p.category)
  const label = catMap[category] || {}
  return {
    name: textOf(p.name),
    owner: textOf(p.owner),
    url: textOf(p.url),
    page: textOf(p.page),
    category,
    categoryZh: textOf(label.zh) || category,
    zh: textOf(p.zh),
    en: textOf(p.en),
    npm: textOf(p.npm),
    version: textOf(p.version),
    stars: numOf(p.stars),
    downloads: numOf(p.downloads),
    install,
    added: textOf(p.added),
    spec,
    specKey: spec.toLowerCase(),
    specRepo: g === null ? '' : g[1].replace(/\.git$/i, '').toLowerCase(),
    repo: repoOf(p.url).toLowerCase(),
  }
}

/**
 * The installed package a catalog row corresponds to, or '' when none does.
 * @param row - a row from {@link prepareRow}.
 * @param maps - the profile's inventory, from {@link installedMaps}.
 */
function installedOwner (row, maps) {
  if (row.specKey !== '') {
    const direct = maps.bySpec[row.specKey]
    if (direct !== undefined) return direct
    if (row.specRepo !== '' && maps.byRepo[row.specRepo] !== undefined) return maps.byRepo[row.specRepo]
  }
  if (row.repo !== '' && maps.byRepo[row.repo] !== undefined) return maps.byRepo[row.repo]
  return ''
}

/** One row in the shape the browser half reads. Internal fields stay internal. */
function itemOf (row, owner, versions) {
  const installedVersion = owner === '' ? '' : textOf(versions[owner])
  return {
    name: row.name,
    owner: row.owner,
    url: row.url,
    page: row.page,
    category: row.category,
    categoryZh: row.categoryZh,
    zh: row.zh,
    en: row.en,
    npm: row.npm,
    version: row.version,
    stars: row.stars,
    downloads: row.downloads,
    install: row.install,
    added: row.added,
    installed: owner !== '',
    installedAs: owner,
    installedVersion,
    update: owner !== '' && updateState(installedVersion, row.version) === 'update',
    trend: row.trend,
    flags: row.flags || [],
  }
}

// Rows and category counts for one catalog version, keyed like the catalog memo.
let preparedMemo = { key: '', rows: null, categories: null }

function preparedCatalog (data, key) {
  if (preparedMemo.key === key && preparedMemo.rows !== null) return preparedMemo
  const catMap = data.categories || {}
  const history = historyFor(key, data)
  const now = Date.now()
  const rows = data.plugins.map((p) => {
    const row = prepareRow(p, catMap)
    row.trend = trendOf(history, row.url, now)
    row.flags = flagsOf(row.trend, row)
    return row
  })
  const counts = {}
  for (const row of rows) {
    const id = row.category || 'other'
    counts[id] = (counts[id] || 0) + 1
  }
  const categories = Object.keys(counts)
    .map((id) => {
      const c = catMap[id] || {}
      return { id, zh: textOf(c.zh) || id, en: textOf(c.en) || id, count: counts[id] }
    })
    .sort((a, b) => b.count - a.count)
  preparedMemo = { key, rows, categories }
  return preparedMemo
}

// The inventory snapshot, memoised: it changes only when the profile does.
let installedMemo = { at: 0, key: '', result: null }
let installedRefresh = null

function invalidateInstalled () {
  installedMemo = { at: 0, key: '', result: null }
}

/** Changes whenever the profile's manifest does — or when it appears at all. */
function profileKey () {
  try {
    const st = statSync(join(home(), 'profiles', profileName(), 'package.json'))
    return home() + '|' + stateDir() + '|' + profileName() + '|' + String(st.size) + ':' + String(st.mtimeMs)
  } catch (e) {
    return 'absent'
  }
}

/**
 * Re-read the profile's inventory, at most once per INSTALLED_TTL_MS — and
 * immediately whenever the manifest changes, so an install is never reported
 * against a snapshot taken before it.
 */
async function refreshInstalled (force) {
  const now = Date.now()
  const key = profileKey()
  if (!force && installedMemo.result !== null && installedMemo.key === key && now - installedMemo.at < INSTALLED_TTL_MS) {
    return installedMemo.result
  }
  const result = await runHelper(['installed', '--profile', profileName()], 60000)
  installedMemo = { at: Date.now(), key, result }
  return result
}

function startInstalledRefresh () {
  if (installedRefresh !== null) return installedRefresh
  installedRefresh = refreshInstalled(false).finally(() => { installedRefresh = null })
  return installedRefresh
}

/**
 * Use a valid on-disk snapshot immediately and refresh it in the background.
 * The first profile after a fresh install has no snapshot, so that case still waits
 * for the helper; subsequent page opens stay fast across DSH restarts.
 */
async function ensureInstalled (force) {
  const key = profileKey()
  const now = Date.now()
  if (!force && installedMemo.result !== null && installedMemo.key === key && now - installedMemo.at < INSTALLED_TTL_MS) return
  if (!force && readInstalled() !== null) {
    startInstalledRefresh()
    return
  }
  await refreshInstalled(force)
}

function pinnedUpdateSpec (spec, version) {
  if (versionParts(version) === null) return ''
  const m = /^(@[^/\s]+\/[^@\s]+|[^@/\s:]+)(?:@[^\s]+)?$/.exec(spec)
  return m === null ? '' : m[1] + '@' + version
}

const exactVersion = value => typeof value === 'string' && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value)

/** Resolve npm's latest tag before pnpm can silently select an older release. */
async function resolveRegistryInstall (spec) {
  const m = /^(@[a-z0-9._-]+\/[a-z0-9._-]+|[a-z0-9._-]+)(?:@([^\s]+))?$/i.exec(spec)
  if (m === null) return { spec }
  const name = m[1]
  let version = m[2]
  if (version === undefined || version === 'latest') {
    try {
      const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(name) + '/latest', {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
        cache: 'no-store',
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const manifest = await response.json()
      if (manifest.name !== name || !exactVersion(manifest.version)) throw new Error('registry 返回的包名或版本无效')
      version = manifest.version
    } catch (e) {
      throw new Error('无法确认 ' + name + ' 的 npm 最新版本，已取消安装：' + textOf(e && e.message))
    }
    spec = name + '@' + version
  }
  return { spec, name, version: exactVersion(version) ? version : '' }
}

function installedMaps (installed) {
  const bySpec = {}
  const byRepo = {}
  const specs = installed && installed.specs ? installed.specs : {}
  for (const key of Object.keys(specs)) {
    bySpec[textOf(key).toLowerCase()] = textOf(key)
    const spec = textOf(specs[key])
    const m = /(?:github:|git\+https:\/\/github\.com\/|https:\/\/github\.com\/)([^/]+)\/([^/#?]+)/i.exec(spec)
    if (m !== null) byRepo[(m[1] + '/' + m[2]).replace(/\.git$/i, '').toLowerCase()] = textOf(key)
  }
  const dirs = installed && Array.isArray(installed.dirNames) ? installed.dirNames : []
  for (const d of dirs) {
    const k = textOf(d).toLowerCase()
    if (bySpec[k] === undefined) bySpec[k] = textOf(d)
  }
  return { bySpec, byRepo }
}

/**
 * Register the market's routes.
 * @param ctx - host context that composes `webServer`.
 */
export function apply (ctx) {
  configureRuntime(ctx)
  // `shell` is only needed for installs, so it is read per request: the route must
  // mount even on a profile that has not composed it yet.
  ctx.inject(['webServer'], (host) => {
    configureRuntime(host)
    host.effect(() => {
      const disposes = []

      disposes.push(host.webServer.register({
        kind: 'exact',
        path: ROUTE_LIST,
        handler: async (request, response) => {
          const foreign = foreignCaller(request)
          if (foreign !== '') {
            sendJson(response, 403, { ok: false, message: '已拒绝跨站请求：' + foreign })
            return
          }
          if (request.method !== 'GET') {
            response.writeHead(405, { allow: 'GET' })
            response.end()
            return
          }
          try {
            const url = new URL(request.url, 'http://127.0.0.1')
            const bypass = url.searchParams.get('bypass') === '1'
            const category = textOf(url.searchParams.get('category')).trim()
            const q = textOf(url.searchParams.get('q')).trim().toLowerCase()
            const sort = safeSort(url.searchParams.get('sort'))
            const only = safeOnly(url.searchParams.get('only'))
            const limit = safeInt(url.searchParams.get('limit'), 100, 1, 5000)
            const offset = safeInt(url.searchParams.get('offset'), 0, 0, 1000000)

            // A fresh cache is exactly what the helper would have decided; spawning it
            // (~150 ms on Windows) only to be told so is pure cost. There is no
            // `sourceUrl` parameter: the UI never sent one, and taking a URL to fetch
            // from a query string is an open door on a route that has no session.
            const cached = readCatalog()
            let summary
            if (!bypass && cached.ok === true) {
              summary = cachedSummary(cached.data)
              if (Date.now() - catalogCheckedAt(cached.data) >= CATALOG_REVALIDATE_MS) {
                // Say what the reader will actually get. The page does NOT re-query by
                // itself when the background check lands, so "先显示本地缓存" would
                // promise a second display that never comes; name the button instead.
                summary.note = '后台正在向云端校验目录；本次显示本地缓存，校验完成后页面会自动更新'
                // A routine revalidation is normal operation, not a fault: the UI
                // styles this as an info callout, while a real fallback stays a warning.
                summary.revalidating = true
                startCatalogRefresh()
              }
            } else {
              summary = await runHelper(bypass ? ['catalog', '--force', '1'] : ['catalog'], 300000)
              if (summary.ok !== true) {
                sendJson(response, 502, {
                  ok: false,
                  message: summary.message || '无法获取插件目录',
                  detail: (summary.tried || []).join(' | ') || summary.stderr || '',
                })
                return
              }
            }

            // Refresh the inventory so the installed badges are current.
            await ensureInstalled(bypass)
            const snapshot = readInstalled()
            const maps = installedMaps(snapshot)
            const versions = snapshot && snapshot.versions ? snapshot.versions : {}

            const catalog = readCatalog()
            if (catalog.ok !== true) {
              sendJson(response, 500, { ok: false, message: catalog.message })
              return
            }
            const prepared = preparedCatalog(catalog.data, catalog.key)
            const all = prepared.rows

            // 'unknown' is its own answer, not a silent "up to date": a plugin the
            // catalog does not carry a version for cannot be judged either way.
            const verdictOf = (row) => {
              const owner = installedOwner(row, maps)
              if (owner === '') return { owner, state: '' }
              return { owner, state: updateState(textOf(versions[owner]), row.version) }
            }

            let installedTotal = 0
            let updatableTotal = 0
            let unknownTotal = 0
            const claimed = new Set()
            for (const row of all) {
              const v = verdictOf(row)
              if (v.owner === '') continue
              claimed.add(v.owner.toLowerCase())
              installedTotal += 1
              if (v.state === 'update') updatableTotal += 1
              else if (v.state === 'unknown') unknownTotal += 1
            }
            // Unlisted bundles are also unknown. Other profile dependencies are not
            // necessarily plugins, so they must not inflate this count.
            const bundles = snapshot && Array.isArray(snapshot.bundles) ? snapshot.bundles : []
            for (const name of bundles) {
              if (!claimed.has(textOf(name).toLowerCase())) unknownTotal += 1
            }

            let rows = all
            if (category !== '') rows = rows.filter((r) => r.category === category)
            if (only === 'installed') rows = rows.filter((r) => installedOwner(r, maps) !== '')
            if (only === 'notinstalled') rows = rows.filter((r) => installedOwner(r, maps) === '')
            if (only === 'updatable') rows = rows.filter((r) => verdictOf(r).state === 'update')
            if (q !== '') {
              rows = rows.filter((r) =>
                r.name.toLowerCase().indexOf(q) >= 0 ||
                r.zh.toLowerCase().indexOf(q) >= 0 ||
                r.en.toLowerCase().indexOf(q) >= 0 ||
                r.owner.toLowerCase().indexOf(q) >= 0)
            }
            const matched = rows.length
            // Trend compares growth per day, so a plugin with a week of history and
            // one with four quiet days are ranked on the same scale; anything
            // without a baseline sorts after every plugin that has one.
            const perDay = (r) => (r.trend && r.trend.ready === true ? r.trend.downloads / Math.max(1, r.trend.days) : -Infinity)
            const sorted = rows.slice().sort((a, b) => {
              if (sort === 'trend') {
                const aReady = a.trend && a.trend.ready === true
                const bReady = b.trend && b.trend.ready === true
                if (aReady !== bReady) return aReady ? -1 : 1
                if (aReady) {
                  const d = perDay(b) - perDay(a)
                  if (d !== 0 && isFinite(d)) return d
                }
                return b.downloads - a.downloads
              }
              if (sort === 'downloads') return b.downloads - a.downloads
              if (sort === 'name') return a.name.localeCompare(b.name)
              if (sort === 'added') return b.added.localeCompare(a.added)
              return b.stars - a.stars
            })
            const page = sorted.slice(offset, offset + limit).map((r) => itemOf(r, installedOwner(r, maps), versions))

            sendJson(response, 200, {
              ok: true,
              payload: {
                items: page,
                categories: prepared.categories,
                count: page.length,
                total: numOf(summary.count) || all.length,
                matched,
                installedTotal,
                updatableTotal,
                unknownTotal,
                offset,
                sort,
                only,
                category,
                q,
                catalogFromCache: summary.fromCache === true,
                catalogRevalidating: summary.revalidating === true,
                fetchedAt: numOf(summary.fetchedAt),
                catalogCheckedAt: numOf(summary.checkedAt),
                catalogRevalidateMs: CATALOG_REVALIDATE_MS,
                catalogUpdated: textOf(summary.updated),
                source: textOf(summary.source),
                note: textOf(summary.note),
              },
            })
          } catch (e) {
            sendJson(response, 500, { ok: false, message: textOf(e && e.message) })
          }
        },
      }))

      disposes.push(host.webServer.register({
        kind: 'exact',
        path: ROUTE_INSTALL,
        handler: async (request, response) => {
          // THE route that most needs this guard: it runs pnpm. See foreignCaller.
          const foreign = foreignCaller(request)
          if (foreign !== '') {
            sendJson(response, 403, { ok: false, message: '已拒绝跨站请求：' + foreign })
            return
          }
          if (request.method !== 'POST') {
            response.writeHead(405, { allow: 'POST' })
            response.end()
            return
          }
          try {
            if (!isJsonRequest(request)) {
              sendJson(response, 415, { ok: false, message: 'Content-Type 必须是 application/json' })
              return
            }
            const raw = await readBody(request)
            let body = {}
            try { body = raw === '' ? {} : JSON.parse(raw) } catch (e) { body = {} }
            const requestedSpec = safeSpec(body.install)
            if (requestedSpec === null) {
              sendJson(response, 400, { ok: false, message: '安装命令无法解析或不安全，已拒绝执行' })
              return
            }
            let spec = requestedSpec
            const update = body.update === true
            let forceUpdate = false
            if (update) {
              const catalog = readCatalog()
              const row = catalog.ok === true
                ? preparedCatalog(catalog.data, catalog.key).rows.find(candidate => candidate.install === body.install)
                : null
              if (row === null || row === undefined || versionParts(row.version) === null) {
                sendJson(response, 400, { ok: false, message: '目录中没有可用于更新的版本信息，请先重新获取目录' })
                return
              }
              spec = pinnedUpdateSpec(requestedSpec, row.version)
              if (spec === '') {
                // Git and other non-registry specs cannot take an npm version suffix.
                // Force pnpm to resolve the source again instead of reusing its lock.
                spec = requestedSpec
                forceUpdate = true
              }
            }
            if (installInProgress) {
              sendJson(response, 409, { ok: false, message: '已有插件正在安装，请等待完成后重试' })
              return
            }
            if (reloadInProgress) {
              sendJson(response, 409, { ok: false, message: '正在重载 profile，完成后再安装插件' })
              return
            }
            installInProgress = true
            try {
              const started = Date.now()
              const target = await resolveRegistryInstall(spec)
              spec = target.spec
              const helperArgs = ['install', spec, '--profile', profileName()]
              if (forceUpdate) helperArgs.push('--force', '1')
              const result = await runHelper(helperArgs, 900000)
              const took = Math.round((Date.now() - started) / 1000)
              // `install` prints no result marker, so the exit code is the verdict.
              if (result.ok === true || result.exitCode === 0) {
                // The badge must not stay stale for the TTL after a successful install.
                const refreshed = await refreshInstalled(true)
                if (refreshed.ok !== true) invalidateInstalled()
                if (target.version) {
                  const snapshot = refreshed.ok === true ? readInstalled() : null
                  const actual = snapshot && snapshot.versions ? snapshot.versions[target.name] : ''
                  if (actual !== target.version) {
                    sendJson(response, 500, {
                      ok: false, spec, seconds: took,
                      message: '安装未通过版本校验：期望 ' + target.version + '，实际 ' + (actual || '无法读取') + '。请重试安装。',
                      log: textOf(result.stdout).slice(-4000),
                    })
                    return
                  }
                }
                sendJson(response, 200, { ok: true, spec, seconds: took, log: textOf(result.stdout).slice(-4000) })
                return
              }
              const code = typeof result.exitCode === 'number' ? result.exitCode : null
              sendJson(response, 500, {
                ok: false,
                spec,
                seconds: took,
                message: code === null ? (result.message || '安装失败') : ('安装失败：pnpm 退出码 ' + String(code)),
                log: (textOf(result.stderr) + '\n' + textOf(result.stdout)).slice(-4000),
              })
            } finally {
              installInProgress = false
            }
          } catch (e) {
            sendJson(response, 500, { ok: false, message: textOf(e && e.message) })
          }
        },
      }))

      disposes.push(host.webServer.register({
        kind: 'exact',
        path: ROUTE_UNINSTALL,
        handler: async (request, response) => {
          // Same guard as install, and for the same reason: this route runs pnpm.
          const foreign = foreignCaller(request)
          if (foreign !== '') {
            sendJson(response, 403, { ok: false, message: '已拒绝跨站请求：' + foreign })
            return
          }
          if (request.method !== 'POST') {
            response.writeHead(405, { allow: 'POST' })
            response.end()
            return
          }
          try {
            if (!isJsonRequest(request)) {
              sendJson(response, 415, { ok: false, message: 'Content-Type 必须是 application/json' })
              return
            }
            const raw = await readBody(request)
            let body = {}
            try { body = raw === '' ? {} : JSON.parse(raw) } catch (e) { body = {} }
            const name = safeName(body.name)
            if (name === '') {
              sendJson(response, 400, { ok: false, message: '包名不合法，已拒绝执行' })
              return
            }
            if (installInProgress) {
              sendJson(response, 409, { ok: false, message: '已有插件正在安装，请等待完成后重试' })
              return
            }
            if (removeInProgress) {
              sendJson(response, 409, { ok: false, message: '已有插件正在卸载，请等待完成后重试' })
              return
            }
            if (reloadInProgress) {
              sendJson(response, 409, { ok: false, message: '正在重载 profile，完成后再卸载插件' })
              return
            }
            removeInProgress = true
            try {
              const started = Date.now()
              const result = await runHelper(['remove', name, '--profile', profileName()], 300000)
              const took = Math.round((Date.now() - started) / 1000)
              if (result.ok === true) {
                // The row's "installed" badge comes from the snapshot; force a re-read
                // so the list cannot keep claiming a package that is already gone.
                const refreshed = await refreshInstalled(true)
                if (refreshed.ok !== true) invalidateInstalled()
                sendJson(response, 200, {
                  ok: true,
                  name,
                  seconds: took,
                  bundlesDropped: result.bundlesDropped === true,
                  stillDir: result.stillDir === true,
                  self: name === SELF_NAME,
                  log: textOf(result.log).slice(-4000),
                })
                return
              }
              if (result.reason === 'not-installed') {
                const refreshed = await refreshInstalled(true)
                if (refreshed.ok !== true) invalidateInstalled()
                sendJson(response, 200, { ok: true, name, seconds: took, alreadyGone: true, log: textOf(result.message) })
                return
              }
              sendJson(response, 500, {
                ok: false,
                name,
                seconds: took,
                message: textOf(result.message) || '卸载失败',
                log: (textOf(result.log) + '\n' + textOf(result.stderr) + textOf(result.stdout)).trim().slice(-4000),
              })
            } finally {
              removeInProgress = false
            }
          } catch (e) {
            sendJson(response, 500, { ok: false, message: textOf(e && e.message) })
          }
        },
      }))

      // Whether the Host is in the middle of a profile-mutating operation. The client
      // greys out 「重载 profile」 from this instead of only from its own local `busy`,
      // so a second window — or a page refreshed mid-install — cannot click into a 409.
      disposes.push(host.webServer.register({
        kind: 'exact',
        path: ROUTE_BUSY,
        handler: async (request, response) => {
          const foreign = foreignCaller(request)
          if (foreign !== '') {
            sendJson(response, 403, { ok: false, message: '已拒绝跨站请求：' + foreign })
            return
          }
          if (request.method !== 'GET' && request.method !== 'HEAD') {
            response.writeHead(405, { allow: 'GET' })
            response.end()
            return
          }
          sendJson(response, 200, {
            ok: true,
            installing: installInProgress,
            removing: removeInProgress,
            reloading: reloadInProgress,
          })
        },
      }))

      disposes.push(host.webServer.register({
        kind: 'exact',
        path: ROUTE_RELOAD,
        handler: async (request, response) => {
          const foreign = foreignCaller(request)
          if (foreign !== '') {
            sendJson(response, 403, { ok: false, message: '已拒绝跨站请求：' + foreign })
            return
          }
          if (request.method !== 'POST') {
            response.writeHead(405, { allow: 'POST' })
            response.end()
            return
          }
          try {
            if (!isJsonRequest(request)) {
              sendJson(response, 415, { ok: false, message: 'Content-Type 必须是 application/json' })
              return
            }
            await readBody(request)
            if (installInProgress) {
              sendJson(response, 409, { ok: false, message: '正在安装插件，完成后再重载 profile' })
              return
            }
            if (reloadInProgress) {
              sendJson(response, 409, { ok: false, message: '已有一次 profile 重载在进行中' })
              return
            }
            // HMR is the supported way to apply a newly installed bundle without a
            // restart: it reads the same profile patches the launcher booted, replaces
            // changed modules, and reconciles new entries. Headless profiles disable
            // it; there the caller must restart DSH instead.
            const hmr = typeof host.get === 'function' ? host.get('hmr') : null
            if (!hmr || typeof hmr.runExclusive !== 'function' || typeof hmr.reconcileProfile !== 'function') {
              sendJson(response, 503, { ok: false, message: '当前 profile 未启用 HMR，无法一键重载；请重启 DSH。' })
              return
            }
            reloadInProgress = true
            try {
              // reconcileProfile throws unless it runs inside runExclusive: HMR uses
              // that transaction to serialize module replacement with its file watches.
              const result = await hmr.runExclusive(() => hmr.reconcileProfile())
              const refreshed = await refreshInstalled(true)
              if (refreshed.ok !== true) invalidateInstalled()
              sendJson(response, 200, {
                ok: true,
                warnings: result && Array.isArray(result.warnings) ? result.warnings : [],
                pending: result && Array.isArray(result.pending) ? result.pending : [],
                restartReason: result && result.restartReason ? String(result.restartReason) : '',
              })
            } finally {
              reloadInProgress = false
            }
          } catch (e) {
            sendJson(response, 500, { ok: false, message: '重载 profile 失败：' + textOf(e && e.message) })
          }
        },
      }))

      // TEMP DEBUG: report what the client-modules registry currently holds for
      // this package, so we can tell whether the browser is being served the
      // freshly written client.js or a bundle captured at entry start.
      disposes.push(host.webServer.register({
        kind: 'exact',
        path: '/swipa5fox-market/debug-bundle',
        handler: async (request, response) => {
          const out = { ok: true }
          try {
            const cm = typeof host.get === 'function' ? host.get('clientModules') : null
            out.hasService = cm !== null && cm !== undefined
            if (cm && cm.table && typeof cm.table.get === 'function') {
              out.ids = Array.from(cm.table.keys())
              const rec = cm.table.get('@swipa5fox/dsh-plugin-market')
              if (rec) {
                const buf = rec.bundle
                const text = buf && typeof buf.toString === 'function' ? buf.toString('utf8') : ''
                out.record = {
                  rev: rec.entry ? String(rec.entry.rev) : '',
                  bytes: text.length,
                  hasPage: text.indexOf('dsxpm-page') >= 0,
                  hasRecheck: text.indexOf('followCheck') >= 0,
                  hasAutoUpdate: text.indexOf('校验完成后页面会自动更新') >= 0,
                  hasOldHeader: text.indexOf('dsxpm-h1') >= 0
                }
              }
            }
            const stat = statSync(join(HERE, 'client', 'client.js'))
            out.disk = { size: stat.size, mtimeMs: Math.round(stat.mtimeMs) }
            // How many browser pages hold the /plugins/events stream right now:
            // zero means the window is running a module graph it can no longer update.
            const watcher = typeof host.get === 'function' ? host.get('hmr') : null
            out.hmrSubscribers = watcher && watcher.connections ? watcher.connections.size : -1
          } catch (e) {
            out.ok = false
            out.message = textOf(e && e.message)
          }
          sendJson(response, 200, out)
        },
      }))

      return () => {
        for (const dispose of disposes) {
          try { dispose() } catch (e) { /* already gone */ }
        }
      }
    }, '@swipa5fox/dsh-plugin-market: http routes')
  })
}
