import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, readdirSync, openSync, closeSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'

const MARKER = '__MARKET_JSON__'
const CATALOG_URL = 'https://awesome-dsh-plugin.com/plugins.json'
const MIRROR = 'https://gh-proxy.com/'
const CDN = 'https://cdn.jsdelivr.net/npm/dsh-plugin-catalog@latest/plugins.json'
const NPM_META = 'https://registry.npmjs.org/dsh-plugin-catalog'
const PROFILE_DEFAULT = process.env.DSH_PROFILE || 'web'

const HOME = process.env.DSH_HOME || join(process.env.USERPROFILE || process.env.HOME || '', '.dsh')
const STATE_DIR = process.env.DSH_MARKET_DIR || join(HOME, '.dsh-plugin-market')
const CATALOG_PATH = join(STATE_DIR, 'catalog.json')

function parseArgs(argv) {
  const flags = {}
  const rest = []
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a.slice(0, 2) === '--') { flags[a.slice(2)] = argv[i + 1]; i += 1 } else rest.push(a)
  }
  return { flags, rest }
}

const parsed = parseArgs(process.argv.slice(2))
const flags = parsed.flags
const action = parsed.rest[0] || ''

const out = (value) => console.log(MARKER + JSON.stringify(value))

function ensureDir() {
  try {
    if (!existsSync(STATE_DIR)) mkdirSync(STATE_DIR, { recursive: true })
    return true
  } catch (e) {
    return false
  }
}

/**
 * Sweep capture files the previous runs could not remove.
 *
 * On Windows a file stays locked while the process that held its handle is still
 * alive, so a helper that was killed mid-run — DSH restarting, the job timeout —
 * leaves its `.out`/`.err` behind. Retrying the unlink at the start of the next run
 * is the only moment that is both safe and cheap.
 */
function pruneRuns(runDir) {
  try {
    const cutoff = Date.now() - 6 * 60 * 60 * 1000
    for (const entry of readdirSync(runDir)) {
      if (!/\.(out|err)$/.test(entry)) continue
      const file = join(runDir, entry)
      try {
        if (statSync(file).mtimeMs < cutoff) rmSync(file, { force: true })
      } catch (e) { /* still locked; the next run tries again */ }
    }
  } catch (e) { /* the run directory may not exist yet */ }
}

function slim(p) {
  const d = p.description || {}
  return {
    name: p.name || '',
    owner: p.owner || '',
    url: p.url || '',
    page: p.page || '',
    category: p.category || '',
    zh: (d.zh || '').slice(0, 300),
    en: (d.en || '').slice(0, 300),
    npm: p.npm || '',
    version: p.version || '',
    stars: typeof p.stars === 'number' ? p.stars : 0,
    downloads: typeof p.downloads === 'number' ? p.downloads : 0,
    install: p.install || '',
    added: p.added || '',
  }
}

const USER_AGENT = '@swipa5fox/dsh-plugin-market'
// How often the cloud copy is re-checked. The payload itself is served from disk, so
// this only controls how often we ask the edge "still the same?" — a 304 costs a few
// hundred bytes, a 200 (~2.6 MB gzipped) is paid only when the catalog really moved.
const REVALIDATE_MS = 15 * 60 * 1000
const PROBE_TIMEOUT_MS = 25000
// The origin serves the fresh, richest copy of the catalog but throttles the ~15 MB
// body hard (minutes on a cold transfer). A conditional request that answers 304
// returns in well under a second, so the long window only matters when data changed.
const ORIGIN_TIMEOUT_MS = 300000
const META_PATH = join(STATE_DIR, 'catalog.meta.json')

function loadMeta() {
  try {
    if (!existsSync(META_PATH)) return null
    const j = JSON.parse(readFileSync(META_PATH, 'utf8'))
    return j && typeof j === 'object' ? j : null
  } catch (e) {
    return null
  }
}

function writeMeta(meta) {
  try { writeFileSync(META_PATH, JSON.stringify(meta)) } catch (e) {  }
}

/**
 * GET a JSON document, conditionally when we already hold a copy of that same URL.
 * A 304 means "the cloud copy is unchanged" and is reported as ok + notModified, so
 * the caller can keep the bytes on disk and only bump the check timestamp.
 */
async function getJson(url, cacheHeaders, timeoutMs) {
  const headers = { 'User-Agent': USER_AGENT, Accept: 'application/json' }
  if (cacheHeaders && cacheHeaders.etag) headers['If-None-Match'] = cacheHeaders.etag
  if (cacheHeaders && cacheHeaders.lastModified) headers['If-Modified-Since'] = cacheHeaders.lastModified
  let res
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs || PROBE_TIMEOUT_MS) })
  } catch (e) {
    const why = e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'timeout' : 'fetch-error'
    return { ok: false, why }
  }
  const etag = res.headers.get('etag') || ''
  const lastModified = res.headers.get('last-modified') || ''
  if (res.status === 304) return { ok: true, notModified: true, etag, lastModified }
  if (res.status !== 200) return { ok: false, why: 'http' + res.status }
  try {
    return { ok: true, notModified: false, data: JSON.parse(await res.text()), etag, lastModified }
  } catch (e) {
    return { ok: false, why: 'bad-json' }
  }
}

/**
 * Where the catalog comes from, in order of preference — cloud, cheapest check first.
 *
 * 1. The origin site: the freshest and richest copy (it regenerates more often than
 *    the npm snapshot). It speaks ETag and cache-control, so an unchanged catalog is
 *    a 304 in well under a second; only a real change pays for the big body.
 * 2. The npm snapshot, pinned to the exact published version on the jsDelivr edge:
 *    ~a day behind the origin, but immutable per version, edge-cached and quick, so
 *    it is the right fallback when the origin is slow or down.
 * 3. @latest on jsDelivr: no version knowledge needed, but tag resolution can lag a
 *    publish by hours.
 * 4. The GitHub proxy of the origin.
 *
 * A copy already on disk is what the UI reads; these sources are only how it is kept
 * current, and the helper runs detached so a slow origin never delays a page.
 */
function sourceAttempts() {
  const custom = flags.url === undefined ? '' : String(flags.url).trim()
  const configured = (process.env.DSH_MARKET_CATALOG_URL || '').trim()
  const attempts = []
  if (custom !== '') attempts.push({ name: 'custom', url: custom })
  else if (configured !== '') attempts.push({ name: 'configured', url: configured })
  attempts.push({ name: 'official', url: CATALOG_URL, timeout: ORIGIN_TIMEOUT_MS })
  attempts.push({ name: 'npm', url: 'npm:' + NPM_META })
  if (CDN !== '') attempts.push({ name: 'cdn', url: CDN })
  if (MIRROR !== '') attempts.push({ name: 'mirror', url: MIRROR + CATALOG_URL })
  return attempts
}

/** Keep the bytes on disk, record that the cloud copy is still current. */
function acceptNotModified(meta, source, tried) {
  const cache = loadCache()
  const checkedAt = Date.now()
  writeMeta(Object.assign({}, meta || {}, { source, checkedAt }))
  return {
    ok: true,
    notModified: true,
    source,
    tried,
    version: (cache && cache.version) || (meta && meta.version) || '',
    updated: (cache && cache.updated) || (meta && meta.updated) || '',
    count: cache && Array.isArray(cache.plugins) ? cache.plugins.length : 0,
    checkedAt,
  }
}

async function fetchCatalog() {
  const meta = loadMeta()
  const tried = []
  for (const attempt of sourceAttempts()) {
    try {
      let data = null
      let version = ''
      let sourceUrl = attempt.url
      let etag = ''
      let lastModified = ''
      if (attempt.url.slice(0, 4) === 'npm:') {
        const info = await getJson(attempt.url.slice(4), null, attempt.timeout)
        if (!info.ok) { tried.push(attempt.name + '=' + info.why); continue }
        const latest = info.data['dist-tags'] && info.data['dist-tags'].latest
        if (!latest) { tried.push(attempt.name + '=no-latest'); continue }
        // Same published version as the copy we hold: nothing to download, only the
        // check timestamp moves. This is the common case and costs one small request.
        if (meta && meta.source === 'npm' && meta.npmVersion === latest && loadCache()) {
          return acceptNotModified(meta, attempt.name, tried)
        }
        sourceUrl = 'https://cdn.jsdelivr.net/npm/dsh-plugin-catalog@' + latest + '/plugins.json'
        const cond = meta && meta.sourceUrl === sourceUrl ? { etag: meta.etag, lastModified: meta.lastModified } : null
        const file = await getJson(sourceUrl, cond, 90000)
        if (file.notModified) return acceptNotModified(meta, attempt.name, tried)
        if (!file.ok) { tried.push(attempt.name + '=' + file.why); continue }
        data = file.data
        version = latest
        etag = file.etag
        lastModified = file.lastModified
      } else {
        const cond = meta && meta.sourceUrl === attempt.url ? { etag: meta.etag, lastModified: meta.lastModified } : null
        const got = await getJson(attempt.url, cond, attempt.timeout)
        if (got.notModified) return acceptNotModified(meta, attempt.name, tried)
        if (!got.ok) { tried.push(attempt.name + '=' + got.why); continue }
        data = got.data
        version = (data && data.updated) || ''
        etag = got.etag
        lastModified = got.lastModified
      }
      if (!data || !Array.isArray(data.plugins)) { tried.push(attempt.name + '=bad-shape'); continue }
      const fetchedAt = Date.now()
      const payload = {
        version,
        updated: data.updated || '',
        fetchedAt,
        categories: data.categories || {},
        plugins: data.plugins.map(slim),
      }
      if (!ensureDir()) { tried.push(attempt.name + '=no-state-dir'); continue }
      writeFileSync(CATALOG_PATH, JSON.stringify(payload))
      const nextMeta = {
        source: attempt.name,
        npmVersion: attempt.url.slice(0, 4) === 'npm:' ? version : '',
        sourceUrl,
        etag,
        lastModified,
        checkedAt: fetchedAt,
        fetchedAt,
        version,
        updated: payload.updated,
        count: payload.plugins.length,
      }
      writeMeta(nextMeta)
      return {
        ok: true, notModified: false, source: attempt.name, tried, version, updated: payload.updated,
        count: payload.plugins.length, path: CATALOG_PATH, bytes: statSync(CATALOG_PATH).size,
        checkedAt: fetchedAt,
      }
    } catch (e) {
      tried.push(attempt.name + '=' + (e && e.message ? e.message : 'error'))
    }
  }
  return { ok: false, tried }
}

function loadCache() {
  try {
    if (!existsSync(CATALOG_PATH)) return null
    const j = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'))
    if (!j || !Array.isArray(j.plugins)) return null
    return j
  } catch (e) {
    return null
  }
}

async function doCatalog() {
  const force = String(flags.force || '') === '1'
  let cache = loadCache()
  const meta = loadMeta()
  const checkedAt = meta && meta.checkedAt ? Number(meta.checkedAt) || 0 : (cache ? Number(cache.fetchedAt) || 0 : 0)
  const ageMs = cache ? Date.now() - checkedAt : Infinity
  const maxAge = flags['max-age'] !== undefined ? Math.max(0, Number(flags['max-age']) || 0) : REVALIDATE_MS
  const isFresh = !!cache && !force && ageMs < maxAge
  let note = ''
  let source = (meta && meta.source) || 'local'
  let tried = []
  let bytes = 0
  let notModified = false

  if (!isFresh) {
    const got = await fetchCatalog()
    tried = got.tried || []
    if (got.ok) {
      source = got.source
      notModified = got.notModified === true
      if (notModified) {
        note = '云端目录未变化（HTTP 304），只更新了校验时间'
      }
      cache = loadCache() || cache
      bytes = got.bytes || 0
    } else if (cache) {
      source = 'local'
      note = '云端目录暂时不可用，继续使用本地缓存（保存于 ' +
        Math.round((Date.now() - (cache.fetchedAt || 0)) / 60000) + ' 分钟前；' + tried.join(' | ') + '）'
    } else {
      return { ok: false, message: '无法获取插件目录：' + tried.join(' | ') }
    }
  }
  if (!cache) cache = loadCache()
  if (!cache) return { ok: false, message: '目录缓存不可读' }
  try { bytes = statSync(CATALOG_PATH).size } catch (e) { bytes = 0 }
  const freshMeta = loadMeta()
  return {
    ok: true, source, tried, fromCache: isFresh, notModified,
    version: cache.version || '',
    updated: cache.updated || '',
    fetchedAt: cache.fetchedAt || 0,
    checkedAt: freshMeta && freshMeta.checkedAt ? Number(freshMeta.checkedAt) || 0 : (cache.fetchedAt || 0),
    ageMs: isFinite(ageMs) ? ageMs : 0,
    count: (cache.plugins || []).length,
    path: CATALOG_PATH, bytes, note,
  }
}

function doInstalled() {
  const profile = flags.profile || PROFILE_DEFAULT
  const profileDir = join(HOME, 'profiles', profile)
  const pkgPath = join(profileDir, 'package.json')
  if (!existsSync(pkgPath)) return { ok: false, message: '没有找到 profile：' + profileDir }
  let manifest = {}
  try {
    manifest = JSON.parse(readFileSync(pkgPath, 'utf8'))
  } catch (e) {
    return { ok: false, message: 'profile package.json 解析失败：' + (e && e.message) }
  }

  const deps = manifest.dependencies || {}
  const specs = {}
  for (const name of Object.keys(deps)) specs[name] = typeof deps[name] === 'string' ? deps[name] : name

  const dirNames = []
  const nm = join(profileDir, 'node_modules')
  try {
    for (const entry of readdirSync(nm, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      if (entry.name.slice(0, 1) === '.') continue
      if (entry.name.slice(0, 1) === '@') {
        try {
          for (const sub of readdirSync(join(nm, entry.name), { withFileTypes: true })) {
            if (sub.isDirectory()) dirNames.push(entry.name + '/' + sub.name)
          }
        } catch (e) {  }
      } else {
        dirNames.push(entry.name)
      }
    }
  } catch (e) {  }

  const bundles = (manifest.dsh && manifest.dsh.profile && manifest.dsh.profile.bundles) || []

  const versions = {}
  for (const name of Object.keys(deps).concat(bundles)) {
    if (versions[name] !== undefined) continue
    try {
      const m = JSON.parse(readFileSync(join(nm, name, 'package.json'), 'utf8'))
      if (m && typeof m.version === 'string' && m.version !== '') versions[name] = m.version
    } catch (e) {  }
  }

  const payload = {
    profile,
    profileDir,
    generatedAt: Date.now(),
    bundles,
    specs,
    dirNames,
    versions,
  }
  if (!ensureDir()) return { ok: false, message: '无法创建状态目录' }
  const installedPath = join(STATE_DIR, 'installed', encodeURIComponent(profile) + '.json')
  mkdirSync(dirname(installedPath), { recursive: true })
  writeFileSync(installedPath, JSON.stringify(payload))
  return {
    ok: true, profile, specCount: Object.keys(specs).length, dirCount: dirNames.length,
    versionCount: Object.keys(versions).length,
    path: installedPath, specs: Object.keys(specs),
  }
}

function modulesYaml(profileDir) {
  try {
    return readFileSync(join(profileDir, 'node_modules', '.modules.yaml'), 'utf8')
  } catch (e) {
    return ''
  }
}

function readJsonEnv(name, fallback) {
  try {
    const value = process.env[name]
    return value === undefined || value === '' ? fallback : JSON.parse(value)
  } catch (e) {
    return fallback
  }
}

function packageManager() {
  const command = process.env.DSH_PACKAGE_MANAGER_COMMAND
  if (typeof command === 'string' && command !== '') {
    const args = readJsonEnv('DSH_PACKAGE_MANAGER_ARGS', [])
    const extraEnv = readJsonEnv('DSH_PACKAGE_MANAGER_ENV', {})
    return {
      command,
      args: Array.isArray(args) ? args : [],
      env: Object.assign({}, process.env, extraEnv && typeof extraEnv === 'object' ? extraEnv : {}),
    }
  }
  const npmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')
  if (!existsSync(npmCli)) return null
  return {
    command: process.execPath,
    args: [npmCli, 'exec', '--yes'],
    env: Object.assign({}, process.env),
    npmCli,
  }
}

function installTargetNames(spec, before, after) {
  const npm = /^(@[^/\s]+\/[^@\s]+|[^@/:\s]+)(?:@[^\s]+)?$/.exec(spec)
  const npmName = npm ? npm[1] : ''
  const repoOf = value => {
    const match = /^(?:github:|(?:git\+)?https:\/\/github\.com\/|git@github\.com:)?([^@/:]+\/[^/#?]+)(?:[#?].*)?$/.exec(value)
    if (!match) return ''
    const subdir = /(?:#|&)path:([^&]+)/.exec(value)
    return match[1].replace(/\.git$/i, '').toLowerCase() + (subdir ? '#path:' + subdir[1] : '')
  }
  const repo = repoOf(spec)
  const oldDeps = before.dependencies || {}
  return Object.keys(after.dependencies || {}).filter(name =>
    !Object.hasOwn(oldDeps, name) || name === npmName ||
    (repo !== '' && repoOf(after.dependencies[name]) === repo))
}

function doInstall() {
  const spec = parsed.rest[1] || ''
  const profile = flags.profile || PROFILE_DEFAULT
  const forceUpdate = String(flags.force || '') === '1'
  const profileDir = join(HOME, 'profiles', profile)
  if (!existsSync(join(profileDir, 'package.json'))) {
    console.error('market: no profile at ' + profileDir)
    process.exit(2)
  }
  if (spec === '') {
    console.error('market: no spec')
    process.exit(2)
  }
  const manager = packageManager()
  if (manager === null) {
    console.error('market: no usable package manager was provided by DSH and npm-cli.js is unavailable')
    process.exit(3)
  }
  const manifestPath = join(profileDir, 'package.json')
  const before = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const beforeDeps = new Set(Object.keys(before.dependencies || {}))

  const env = Object.assign({}, process.env, {
    npm_config_yes: 'true',
    npm_config_update_notifier: 'false',
    npm_config_fund: 'false',
    npm_config_audit: 'false',

    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'url.https://github.com/.insteadOf',
    GIT_CONFIG_VALUE_0: 'git+ssh://git@github.com/',
  })

  const recorded = modulesYaml(profileDir)
  const major = /pnpm@(\d+)\./.exec(recorded)
  const pnpmSpec = major === null ? 'pnpm' : 'pnpm@' + major[1]

  const baseArgs = ['add', spec, '-w', '--dir', profileDir]
  const updateArgs = forceUpdate ? ['--force'] : []

  // `remove` drives the same runner with the same output capture, so the removal path
  // inherits the install path's pnpm quirks (build-script refusal, git rewrite env)
  // instead of growing a second, subtly different spawn.
  const runPnpm = (extraArgs) => runPnpmWith(baseArgs.concat(extraArgs || []))

  function runPnpmWith (commandArgs) {
    if (!ensureDir()) return { status: 1, error: null, output: '无法创建状态目录' }
    const runDir = join(STATE_DIR, '.runs')
    let ofd = 0
    let efd = 0
    const tag = 'install-' + Date.now() + '-' + process.pid
    const outPath = join(runDir, tag + '.out')
    const errPath = join(runDir, tag + '.err')
    try {
      mkdirSync(runDir, { recursive: true })
      pruneRuns(runDir)
      ofd = openSync(outPath, 'w')
      efd = openSync(errPath, 'w')
    } catch (e) {
      if (ofd !== 0) closeSync(ofd)
      if (efd !== 0) closeSync(efd)
      return { status: 1, error: null, output: '无法创建运行目录：' + (e && e.message) }
    }
    let r
    try {

      const prefix = manager.npmCli
        ? manager.args.concat(['--package=' + pnpmSpec, '--', 'pnpm'])
        : manager.args
      r = spawnSync(
        manager.command,
        prefix.concat(commandArgs),
        {
          cwd: profileDir,
          stdio: ['ignore', ofd, efd],
          env: Object.assign({}, env, manager.env),
          // Windows only: without this a console window flashes for every child the
          // package manager spawns (git, node-gyp) under a GUI parent.
          windowsHide: true,
        },
      )
    } finally {
      closeSync(ofd)
      closeSync(efd)
    }
    const read = (p) => { try { return readFileSync(p, 'utf8') } catch (e) { return '' } }
    const output = read(outPath) + read(errPath)
    try { rmSync(outPath, { force: true }) } catch (e) {  }
    try { rmSync(errPath, { force: true }) } catch (e) {  }
    return { status: r.status, error: r.error, output }
  }

  let result = runPnpm(updateArgs)

  if (result.error === null || result.error === undefined) {
    if (result.status !== 0 && result.output.includes('ERR_PNPM_IGNORED_BUILDS')) {
      console.log('market: pnpm refused because a dependency has an unreviewed build script.')
      console.log('market: retrying with --ignore-scripts (nothing gets built, nothing is approved).')
      console.log('market: to build such a package deliberately, run `pnpm approve-builds` in the profile.')
      const retry = runPnpm(updateArgs.concat(['--ignore-scripts']))
      result = { status: retry.status, error: retry.error, output: result.output + '\n' + retry.output }
    }
  }

  if (result.output !== '') console.log(result.output)
  if (result.error) {
    console.error('market: spawn failed: ' + result.error.message)
    process.exit(1)
  }
  if (result.status !== 0) process.exit(result.status === null ? 1 : result.status)

  const after = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const bundles = (after.dsh && after.dsh.profile && after.dsh.profile.bundles) || []
  let changed = false
  for (const name of installTargetNames(spec, before, after)) {
    let isBundle = false
    try {
      const m = JSON.parse(readFileSync(join(profileDir, 'node_modules', name, 'package.json'), 'utf8'))
      isBundle = !!(m.dsh && m.dsh.bundle)
    } catch (e) {
      isBundle = false
    }
    if (isBundle && bundles.indexOf(name) < 0) {
      bundles.push(name)
      changed = true
    }
  }
  if (changed) {
    after.dsh = Object.assign({}, after.dsh, {
      profile: Object.assign({}, after.dsh && after.dsh.profile, { bundles }),
    })
    writeFileSync(manifestPath, JSON.stringify(after, null, 2) + '\n')
    console.log('market: updated dsh.profile.bundles')
  }
  const added = Object.keys(after.dependencies || {}).filter((n) => !beforeDeps.has(n))
  console.log('market: installed=[' + added.join(', ') + ']')
  console.log('market: bundles=[' + bundles.join(', ') + ']')
  process.exit(0)
}

const NAME_RE = /^(@[a-z0-9._~-]+\/[a-z0-9._~-]+|[a-z0-9._~-]+)$/i

/**
 * Remove one package from the profile.
 *
 * Deliberately narrow: it takes a dependency NAME that the profile manifest already
 * declares, never a spec, never a version, never a path. pnpm shells out to arbitrary
 * lifecycle scripts, so the only inputs that reach it here are names this profile
 * already lists — a name the UI has no way to invent.
 */
function doRemove() {
  const name = parsed.rest[1] || ''
  const profile = flags.profile || PROFILE_DEFAULT
  const profileDir = join(HOME, 'profiles', profile)
  const manifestPath = join(profileDir, 'package.json')
  if (!existsSync(manifestPath)) {
    console.error('market: no profile at ' + profileDir)
    process.exit(2)
  }
  if (!NAME_RE.test(name)) {
    console.error('market: refusing an invalid package name: ' + name)
    process.exit(2)
  }
  const before = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const deps = before.dependencies || {}
  if (!Object.hasOwn(deps, name)) {
    // Not an error the user needs to debug: the package is simply not installed.
    out({ ok: false, reason: 'not-installed', message: name + ' 不在 profile 的依赖中，无需卸载' })
    process.exit(0)
  }
  const manager = packageManager()
  if (manager === null) {
    console.error('market: no usable package manager was provided by DSH and npm-cli.js is unavailable')
    process.exit(3)
  }

  const env = Object.assign({}, process.env, {
    npm_config_yes: 'true',
    npm_config_update_notifier: 'false',
    npm_config_fund: 'false',
    npm_config_audit: 'false',
  })
  const recorded = modulesYaml(profileDir)
  const major = /pnpm@(\d+)\./.exec(recorded)
  const pnpmSpec = major === null ? 'pnpm' : 'pnpm@' + major[1]

  if (!ensureDir()) {
    console.error('market: cannot create the state directory')
    process.exit(1)
  }
  const runDir = join(STATE_DIR, '.runs')
  const tag = 'remove-' + Date.now() + '-' + process.pid
  const outPath = join(runDir, tag + '.out')
  const errPath = join(runDir, tag + '.err')
  let ofd = 0
  let efd = 0
  try {
    mkdirSync(runDir, { recursive: true })
    pruneRuns(runDir)
    ofd = openSync(outPath, 'w')
    efd = openSync(errPath, 'w')
  } catch (e) {
    console.error('market: cannot create the run directory: ' + (e && e.message))
    process.exit(1)
  }
  let r
  try {
    // -w removes it from the workspace root manifest (the profile's package.json);
    // --dir pins pnpm to this profile instead of whatever cwd it inherited.
    const args = ['remove', name, '-w', '--dir', profileDir]
    const commandArgs = manager.npmCli
      ? manager.args.concat(['--package=' + pnpmSpec, '--', 'pnpm']).concat(args)
      : manager.args.concat(args)
    r = spawnSync(manager.command, commandArgs, {
      cwd: profileDir,
      stdio: ['ignore', ofd, efd],
      env: Object.assign({}, env, manager.env),
      windowsHide: true,
    })
  } finally {
    closeSync(ofd)
    closeSync(efd)
  }
  const read = (p) => { try { return readFileSync(p, 'utf8') } catch (e) { return '' } }
  const output = read(outPath) + read(errPath)
  try { rmSync(outPath, { force: true }) } catch (e) {  }
  try { rmSync(errPath, { force: true }) } catch (e) {  }
  if (r.error) {
    // Report through the marker, not just stderr: the host reads the last marker line
    // and otherwise can only say "the helper printed no result" with no reason.
    out({ ok: false, message: '无法启动包管理器：' + r.error.message })
    process.exit(1)
  }
  if (r.status !== 0) {
    out({
      ok: false,
      message: '卸载失败：pnpm 退出码 ' + String(r.status),
      log: output.slice(-4000),
    })
    process.exit(r.status === null ? 1 : r.status)
  }

  // pnpm removes the dependency but knows nothing about the profile's bundle list, so
  // a name left in dsh.profile.bundles would keep being composed at boot and fail to
  // resolve. The install path adds itself here; removal has to be symmetric.
  let bundlesDropped = false
  try {
    const after = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const bundles = (after.dsh && after.dsh.profile && after.dsh.profile.bundles) || []
    const kept = bundles.filter((b) => b !== name)
    if (kept.length !== bundles.length) {
      after.dsh = Object.assign({}, after.dsh, {
        profile: Object.assign({}, after.dsh && after.dsh.profile, { bundles: kept }),
      })
      writeFileSync(manifestPath, JSON.stringify(after, null, 2) + '\n')
      bundlesDropped = true
    }
  } catch (e) {  }

  const stillDir = existsSync(join(profileDir, 'node_modules', name))
  out({ ok: true, name, bundlesDropped, stillDir, log: output.slice(-2000) })
  process.exit(0)
}

if (action === 'catalog') {
  out(await doCatalog())
} else if (action === 'installed') {
  out(doInstalled())
} else if (action === 'install') {
  doInstall()
} else if (action === 'remove') {
  doRemove()
} else {
  console.error('market: unknown action')
  process.exit(2)
}
