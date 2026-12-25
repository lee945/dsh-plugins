/**
 * Host half of dsh-mcp-panel 2.x.
 *
 * Data model: the ordinary `@deepseek-ai/dsh-mcp-client` insert rows in this
 * profile's `cordis.patch.yml` — the same rows CC Switch 4.x writes and edits.
 * CC Switch is the primary archiver; every successful panel write is mirrored
 * into its local `mcp_servers` row (best effort) so its MCP page keeps showing
 * the edited definition and the DSH on/off checkbox.
 *
 * This deliberately does not go through `ConfigEditor.editRow`: that service
 * persists an id-targeted override block, and CC Switch counts such a block as
 * a second plugin with the same id ("plugin id ... already in use"). Rows here
 * are rewritten in their original `insert` block instead, exactly like CC
 * Switch does. Other patches in the profile are left alone.
 */
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { parseDocument, isMap, isSeq, isNode } from 'yaml'
import { withFileLock, writeFileAtomic } from '@deepseek-ai/dsh-atomic-write'
import { RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'
const REMOTE_NAMESPACE = 'mcpNativeRows'
const CLIENT_MODULE = '@deepseek-ai/dsh-mcp-client'
const ID_PREFIX = 'cc-switch-mcp-'
const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/
const YAML_TAGS = [{ tag: 'tag:yaml.org,2002:js', resolve: (value) => value }]
const require = createRequire(import.meta.url)

function invalid(message) {
  return new RemoteError('gateway/bad-request', message, {})
}

function loadDocument(text) {
  const doc = parseDocument(text, { customTags: YAML_TAGS })
  if (doc.errors.length > 0) throw invalid(`cordis.patch.yml is not valid YAML: ${doc.errors[0].message}`)
  if (!isSeq(doc.contents)) throw invalid('cordis.patch.yml must be a top-level YAML sequence')
  return doc
}

function plain(value) {
  return value === undefined || value === null || typeof value !== 'object'
    ? {}
    : JSON.parse(JSON.stringify(value))
}

/** Read every direct @deepseek-ai/dsh-mcp-client row in the profile patch. */
export function parseNativeRows(text) {
  const doc = loadDocument(text)
  const rows = []
  for (let patchIndex = 0; patchIndex < doc.contents.items.length; patchIndex += 1) {
    const patch = doc.contents.items[patchIndex]
    if (!isMap(patch)) continue
    const insert = patch.get('insert', true)
    if (!isSeq(insert)) continue
    for (let rowIndex = 0; rowIndex < insert.items.length; rowIndex += 1) {
      const node = insert.items[rowIndex]
      if (!isMap(node) || node.get('name') !== CLIENT_MODULE) continue
      const id = node.get('id')
      if (typeof id !== 'string' || id === '') throw invalid('A DeepSeek Harness MCP entry has no id')
      const configNode = node.get('config', true)
      const raw = isNode(configNode) ? plain(configNode.toJS(doc)) : {}
      if (raw.serverName === undefined && typeof raw.name === 'string') raw.serverName = raw.name
      const name = raw.serverName
      if (typeof name !== 'string' || !SERVER_NAME_PATTERN.test(name)) {
        throw invalid(`MCP entry ${id} has an invalid serverName`)
      }
      rows.push({
        id,
        name,
        node,
        patch,
        patchIndex,
        rowIndex,
        enabled: node.get('disabled') !== true,
        raw,
      })
    }
  }
  const seenNames = new Set()
  const seenIds = new Set()
  for (const row of rows) {
    if (seenNames.has(row.name)) throw invalid(`Duplicate DeepSeek Harness MCP server '${row.name}'`)
    if (seenIds.has(row.id)) throw invalid(`Duplicate DeepSeek Harness plugin id '${row.id}'`)
    seenNames.add(row.name)
    seenIds.add(row.id)
  }
  return { doc, rows }
}

/** Convert a row's stored mcp-client config into the panel's editable shape. */
function viewEntry(raw, enabled) {
  const src = plain(raw)
  const http = src.transport === 'streamable-http' || src.transport === 'http'
    || (src.transport === undefined && typeof src.url === 'string' && src.url !== '')
  const entry = { ...src }
  delete entry.enabled
  delete entry.disabled
  entry.transport = http ? 'streamable-http' : 'stdio'
  if (http) {
    delete entry.command
    delete entry.args
    delete entry.env
    delete entry.cwd
    entry.url = String(src.url ?? '')
    entry.headers = src.headers !== null && typeof src.headers === 'object' ? { ...src.headers } : {}
  } else {
    delete entry.url
    delete entry.headers
    entry.command = String(src.command ?? '')
    entry.args = Array.isArray(src.args) ? src.args.map(String) : []
    entry.env = src.env !== null && typeof src.env === 'object' ? { ...src.env } : {}
    entry.cwd = String(src.cwd ?? '')
  }
  entry.serverName = src.serverName
  entry.enabled = enabled !== false
  return entry
}

/** Sanitize the browser's draft; only mcp-client fields are persisted. */
function normalizeConfig(input, name) {
  if (!SERVER_NAME_PATTERN.test(name)) throw invalid('The name must be 1-32 letters, digits, underscores, or hyphens')
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw invalid('The server config is missing')
  const out = plain(input)
  delete out.serverName
  delete out.enabled
  delete out.disabled
  const transportInput = out.transport
  delete out.transport
  const http = transportInput === 'streamable-http' || transportInput === 'http' || transportInput === 'streamableHttp'
  if (http) {
    for (const key of ['command', 'args', 'env', 'cwd']) delete out[key]
    out.url = String(out.url ?? '').trim()
    if (out.url === '') throw invalid('A streamable-http server needs a URL')
    if (out.headers === undefined || out.headers === null) out.headers = {}
    if (typeof out.headers !== 'object' || Array.isArray(out.headers)) throw invalid('Request headers must be a KEY=VALUE object')
    if (Object.keys(out.headers).length === 0) delete out.headers
    else out.headers = Object.fromEntries(Object.entries(out.headers).map(([k, v]) => [String(k), String(v)]))
  } else {
    for (const key of ['url', 'headers']) delete out[key]
    out.command = String(out.command ?? '').trim()
    if (out.command === '') throw invalid('A stdio server needs a command')
    out.args = Array.isArray(out.args) ? out.args.map(String) : []
    if (out.args.length === 0) delete out.args
    if (out.env === undefined || out.env === null) out.env = {}
    if (typeof out.env !== 'object' || Array.isArray(out.env)) throw invalid('Environment must be a KEY=VALUE object')
    if (Object.keys(out.env).length === 0) delete out.env
    else out.env = Object.fromEntries(Object.entries(out.env).map(([k, v]) => [String(k), String(v)]))
    out.cwd = String(out.cwd ?? '').trim()
    if (out.cwd === '') delete out.cwd
  }
  return { ...out, transport: http ? 'streamable-http' : 'stdio', serverName: name }
}

function allEntryIds(doc) {
  const ids = new Set()
  for (const item of doc.contents.items) {
    if (!isMap(item)) continue
    const own = item.get('id')
    if (typeof own === 'string') ids.add(own)
    const insert = item.get('insert', true)
    if (isSeq(insert)) {
      for (const row of insert.items) {
        if (isMap(row) && typeof row.get('id') === 'string') ids.add(row.get('id'))
      }
    }
  }
  return ids
}

function findRow(rows, name) {
  const row = rows.find((candidate) => candidate.name === name)
  if (row === undefined) throw invalid(`MCP server '${name}' is not an editable MCP client row in this profile`)
  return row
}

/** Remove override blocks that would make CC Switch count one plugin id twice. */
function dropIdOverrides(doc, id) {
  for (let index = doc.contents.items.length - 1; index >= 0; index -= 1) {
    const item = doc.contents.items[index]
    if (isMap(item) && item.get('id') === id && !item.has('insert')) doc.contents.items.splice(index, 1)
  }
}

function textOf(doc) {
  const text = String(doc)
  parseNativeRows(text)
  return text.endsWith('\n') ? text : `${text}\n`
}

/** Pure transform for saving a new or existing row. */
export function saveNativeRow(text, request) {
  const mode = request?.mode === 'edit' ? 'edit' : 'create'
  const name = String(request?.name ?? '').trim()
  if (!SERVER_NAME_PATTERN.test(name)) throw invalid('The name must be 1-32 letters, digits, underscores, or hyphens')
  const enabled = request?.enabled !== false
  const { doc, rows } = parseNativeRows(text)
  if (mode === 'create') {
    if (rows.some((row) => row.name === name)) throw invalid(`A server named '${name}' already exists`)
    const id = `${ID_PREFIX}${name}`
    if (allEntryIds(doc).has(id)) throw invalid(`DeepSeek Harness plugin id '${id}' is already in use`)
    const config = normalizeConfig(request?.config, name)
    const entry = { id, name: CLIENT_MODULE, config }
    if (!enabled) entry.disabled = true
    doc.add(doc.createNode({ insert: [entry] }))
    return textOf(doc)
  }
  const original = String(request?.originalName ?? name).trim()
  if (original !== name) throw invalid('Renaming is not supported for CC Switch shared rows; create a new server and disable the old one')
  const row = findRow(rows, name)
  const config = normalizeConfig(request?.config, name)
  row.node.set('config', doc.createNode(config))
  if (enabled) row.node.delete('disabled')
  else row.node.set('disabled', true)
  dropIdOverrides(doc, row.id)
  return textOf(doc)
}

/** Pure transform for switching a row on/off without losing its definition. */
export function setNativeRowEnabled(text, request) {
  const name = String(request?.name ?? '').trim()
  const { doc, rows } = parseNativeRows(text)
  const row = findRow(rows, name)
  const enabled = request?.enabled === true
  if (enabled) row.node.delete('disabled')
  else row.node.set('disabled', true)
  dropIdOverrides(doc, row.id)
  return { text: textOf(doc), id: row.id, enabled }
}

/** Pure transform for deleting the DSH row (the CC archive keeps its definition). */
export function removeNativeRow(text, request) {
  const name = String(request?.name ?? '').trim()
  const { doc, rows } = parseNativeRows(text)
  const row = findRow(rows, name)
  // Remove the row from its insert sequence. If that leaves the sequence empty,
  // remove the top-level insert patch too, as configEditor/CC Switch do.
  const seq = row.patch.get('insert', true)
  const at = seq.items.indexOf(row.node)
  if (at >= 0) seq.items.splice(at, 1)
  if (seq.items.length === 0) doc.contents.items.splice(row.patchIndex, 1)
  dropIdOverrides(doc, row.id)
  return { text: textOf(doc), id: row.id }
}

function archiveSpec(config) {
  const http = config.transport === 'streamable-http'
  const spec = { type: http ? 'http' : 'stdio' }
  if (http) {
    spec.url = config.url
    if (config.headers && Object.keys(config.headers).length > 0) spec.headers = { ...config.headers }
  } else {
    spec.command = config.command
    if (Array.isArray(config.args) && config.args.length > 0) spec.args = [...config.args]
    if (config.env && Object.keys(config.env).length > 0) spec.env = { ...config.env }
    if (typeof config.cwd === 'string' && config.cwd !== '') spec.cwd = config.cwd
  }
  return spec
}

/** Convert one CC Switch `mcp_servers.server_config` JSON record to a native row config. */
export function configFromArchive(row) {
  let spec
  try { spec = JSON.parse(String(row?.server_config ?? '')) } catch { return null }
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) return null
  const type = spec.type
  if (type === 'http' || type === 'streamable-http' || (type === undefined && typeof spec.url === 'string')) {
    const url = typeof spec.url === 'string' ? spec.url.trim() : ''
    if (url === '') return null
    const config = { transport: 'streamable-http', url, serverName: row.id }
    if (spec.headers !== null && typeof spec.headers === 'object' && !Array.isArray(spec.headers)) {
      const headers = Object.fromEntries(Object.entries(spec.headers).map(([k, v]) => [String(k), String(v)]))
      if (Object.keys(headers).length > 0) config.headers = headers
    }
    return config
  }
  if (type === 'stdio' || (type === undefined && typeof spec.command === 'string')) {
    const command = typeof spec.command === 'string' ? spec.command.trim() : ''
    if (command === '') return null
    const config = { transport: 'stdio', command, serverName: row.id }
    if (Array.isArray(spec.args)) config.args = spec.args.map(String)
    if (spec.env !== null && typeof spec.env === 'object' && !Array.isArray(spec.env)) {
      const env = Object.fromEntries(Object.entries(spec.env).map(([k, v]) => [String(k), String(v)]))
      if (Object.keys(env).length > 0) config.env = env
    }
    if (typeof spec.cwd === 'string' && spec.cwd.trim() !== '') config.cwd = spec.cwd.trim()
    return config
  }
  return null
}

/** Read CC Switch's local MCP servers that are marked for DSH. */
function readCcSwitchForDsh() {
  const dbPath = join(homedir(), '.cc-switch', 'cc-switch.db')
  if (!existsSync(dbPath)) return { ok: false, message: 'CC Switch database not found', rows: [] }
  let db
  try {
    const { DatabaseSync } = require('node:sqlite')
    db = new DatabaseSync(dbPath, { readOnly: true })
    db.exec('PRAGMA busy_timeout = 5000')
    const rows = db.prepare('SELECT id, server_config FROM mcp_servers WHERE enabled_dsh = 1 ORDER BY id').all()
    return { ok: true, rows }
  } catch (error) {
    return { ok: false, message: String(error?.message ?? error), rows: [] }
  } finally {
    try { db?.close() } catch { /* already closed */ }
  }
}

/**
 * Keep CC Switch's own MCP archive in step with a panel edit. This is an
 * auxiliary sync: if CC Switch is absent or its DB is locked, the DSH row is
 * still saved and the caller receives a warning.
 */
function syncArchive(name, config, enabled, remove) {
  const dbPath = join(homedir(), '.cc-switch', 'cc-switch.db')
  if (!existsSync(dbPath)) return { synced: false, message: 'CC Switch database not found' }
  let db
  try {
    const { DatabaseSync } = require('node:sqlite')
    db = new DatabaseSync(dbPath)
    db.exec('PRAGMA busy_timeout = 5000')
    const existing = db.prepare('SELECT id, server_config FROM mcp_servers WHERE id = ?').get(name)
    if (remove) {
      if (existing !== undefined) db.prepare('UPDATE mcp_servers SET enabled_dsh = 0 WHERE id = ?').run(name)
      return { synced: true }
    }
    const spec = config === null ? undefined : archiveSpec(config)
    if (existing !== undefined) {
      if (spec === undefined) {
        db.prepare('UPDATE mcp_servers SET enabled_dsh = ? WHERE id = ?').run(enabled ? 1 : 0, name)
      } else {
        let merged = {}
        try {
          const parsed = JSON.parse(String(existing.server_config))
          if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) merged = parsed
        } catch { /* replace an unreadable archive spec with what the panel knows */ }
        for (const key of ['type', 'command', 'args', 'env', 'cwd', 'url', 'headers']) delete merged[key]
        Object.assign(merged, spec)
        // CC Switch writes every spec field below `config` for DSH. Its legacy
        // `disabled` flag is not an mcp-client config field, so never mirror it.
        delete merged.disabled
        delete merged.enabled
        db.prepare('UPDATE mcp_servers SET server_config = ?, enabled_dsh = ? WHERE id = ?')
          .run(JSON.stringify(merged), enabled ? 1 : 0, name)
      }
    } else if (spec !== undefined) {
      db.prepare('INSERT INTO mcp_servers (id, name, server_config, enabled_dsh) VALUES (?, ?, ?, ?)')
        .run(name, name, JSON.stringify(spec), enabled ? 1 : 0)
    }
    return { synced: true }
  } catch (error) {
    return { synced: false, message: String(error?.message ?? error) }
  } finally {
    try { db?.close() } catch { /* already closed */ }
  }
}

/** Count the tools currently contributed under each server's namespace. */
function toolsByServer(ctx, names) {
  const counts = {}
  let tools = []
  try { tools = ctx.get('tools')?.getAll?.() ?? [] } catch { tools = [] }
  for (const name of names) {
    const prefix = `mcp__${name}__`
    counts[name] = tools.reduce((total, tool) => total + (typeof tool?.name === 'string' && tool.name.startsWith(prefix) ? 1 : 0), 0)
  }
  return counts
}

export default class NativeMcpRows extends TypertRemoteService {
  constructor(ctx) {
    super(ctx, REMOTE_NAMESPACE, { namespace: REMOTE_NAMESPACE })
    this.ctx = ctx
  }

  get profile() {
    const profile = this.ctx.get('profileContext') ?? this.ctx.profileContext
    if (profile !== undefined) return profile
    const dir = process.env.DSH_PROFILE_DIR
    if (typeof dir === 'string' && dir !== '') return { dir, patchPath: join(dir, 'cordis.patch.yml'), home: join(dir, '..', '..') }
    throw new Error('profileContext is not available')
  }

  get patchPath() {
    return this.profile.patchPath ?? join(this.profile.dir, 'cordis.patch.yml')
  }

  async list() {
    let text
    try { text = await readFile(this.patchPath, 'utf8') } catch (error) {
      return { ok: false, writable: false, servers: {}, statuses: [], message: String(error?.message ?? error) }
    }
    let rows
    try { rows = parseNativeRows(text).rows } catch (error) {
      return { ok: false, writable: false, servers: {}, statuses: [], message: String(error?.message ?? error) }
    }
    const servers = {}
    for (const row of rows) servers[row.name] = viewEntry(row.raw, row.enabled)
    const counts = toolsByServer(this.ctx, rows.map((row) => row.name))
    const statuses = rows.map((row) => ({
      name: row.name,
      configured: true,
      status: row.enabled
        ? (counts[row.name] > 0 ? { state: 'connected', toolCount: counts[row.name] } : { state: 'waiting-tools' })
        : { state: 'disabled' },
    }))
    return { ok: true, writable: true, servers, statuses, message: null }
  }

  async exclusive(operation) {
    const profile = this.profile
    const run = () => withFileLock(join(profile.dir, 'package.json'), () => withFileLock(
      profile.home === undefined ? this.patchPath : join(profile.home, 'cordis.patch.yml'),
      () => withFileLock(this.patchPath, operation, { waitMs: 10000 }),
      { waitMs: 10000 },
    ), { waitMs: 10000 })
    const hmr = this.ctx.get('hmr')
    return hmr !== undefined && typeof hmr.runExclusive === 'function' ? hmr.runExclusive(run) : run()
  }

  async commit(change) {
    let archive = null
    await this.exclusive(async () => {
      const before = await readFile(this.patchPath, 'utf8')
      const candidate = change(before)
      await writeFileAtomic(this.patchPath, candidate.text, { mode: 0o600 })
      archive = candidate.archive
    })
    return archive
  }

  async save(request) {
    let outcome = null
    const archive = await this.commit((text) => {
      const mode = request?.mode === 'edit' ? 'edit' : 'create'
      const name = String(request?.name ?? '').trim()
      const next = saveNativeRow(text, request)
      const parsed = parseNativeRows(next).rows.find((row) => row.name === name)
      outcome = { mode, name, enabled: parsed.enabled, raw: parsed.raw }
      return { text: next, archive: { name, config: viewEntry(parsed.raw, parsed.enabled), enabled: parsed.enabled, remove: false } }
    })
    const sync = syncArchive(outcome.name, archive.config, outcome.enabled, false)
    const state = await this.list()
    return { ...state, archive: sync, saved: outcome.name }
  }

  async setEnabled(request) {
    const name = String(request?.name ?? '').trim()
    let archiveInfo = null
    const archive = await this.commit((text) => {
      const result = setNativeRowEnabled(text, request)
      const parsed = parseNativeRows(result.text).rows.find((row) => row.name === name)
      archiveInfo = { name, config: viewEntry(parsed.raw, parsed.enabled), enabled: result.enabled, remove: false }
      return { text: result.text, archive: archiveInfo }
    })
    const sync = syncArchive(archive.name, archive.config, archive.enabled, false)
    const state = await this.list()
    return { ...state, archive: sync }
  }

  async removeRow(request) {
    const name = String(request?.name ?? '').trim()
    const archive = await this.commit((text) => {
      const result = removeNativeRow(text, request)
      return { text: result.text, archive: { name, config: null, enabled: false, remove: true } }
    })
    const sync = syncArchive(archive.name, null, false, true)
    const state = await this.list()
    return { ...state, archive: sync }
  }

  /** Import CC Switch's locally enabled-for-DSH servers that are missing from this profile. */
  async importLocal() {
    const local = readCcSwitchForDsh()
    if (!local.ok) throw invalid(local.message)
    const imported = []
    const skipped = []
    let archiveSynced = true
    let archiveMessage
    await this.exclusive(async () => {
      let text = await readFile(this.patchPath, 'utf8')
      const existing = new Set(parseNativeRows(text).rows.map((row) => row.name))
      for (const row of local.rows) {
        const name = String(row.id)
        if (existing.has(name)) continue
        if (!SERVER_NAME_PATTERN.test(name)) { skipped.push({ name, reason: 'invalid name' }); continue }
        const config = configFromArchive(row)
        if (config === null) { skipped.push({ name, reason: 'unsupported transport or missing command/url' }); continue }
        try {
          text = saveNativeRow(text, { mode: 'create', name, enabled: true, config })
          existing.add(name)
          imported.push({ name, config })
        } catch (error) {
          skipped.push({ name, reason: String(error?.message ?? error) })
        }
      }
      if (imported.length > 0) {
        await writeFileAtomic(this.patchPath, text, { mode: 0o600 })
      }
    })
    for (const item of imported) {
      const result = syncArchive(item.name, item.config, true, false)
      if (!result.synced) { archiveSynced = false; archiveMessage = result.message }
    }
    const state = await this.list()
    return {
      ...state,
      archive: { synced: archiveSynced, ...(archiveMessage === undefined ? {} : { message: archiveMessage }) },
      imported: imported.map((item) => item.name),
      skipped,
      available: local.rows.length,
    }
  }
}

Object.defineProperty(NativeMcpRows.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      { method: 'list', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'save', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'setEnabled', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'removeRow', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'importLocal', invocation: Object.freeze({ kind: 'direct' }) },
    ]),
  }),
})
