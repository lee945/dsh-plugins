/**
 * Host half of the skill manager bundle.
 *
 * Owns one Remote namespace (`skillManager`) that the Skills panel calls: it
 * discovers the local skill roots the filesystem provider scans, reports every
 * skill file in them, and reads, writes, or removes one `SKILL.md`. The browser
 * has no file-write authority of its own (`workspaceFiles` exposes no mutation
 * operation), so this service is the only way the panel can edit skills.
 *
 * Every path it accepts is confined to a skill root resolved from the Session's
 * own working directory, keeps the one-level shape the provider discovers
 * (`<root>/<name>/SKILL.md` or `<root>/<name>.md`), and is checked against the
 * root's real path so a junction cannot carry a write outside it.
 *
 * Remote method markers are written onto the prototype directly instead of
 * through decorator syntax, because this bundle ships plain JavaScript; the
 * Gateway reads exactly this versioned descriptor from a Service prototype.
 */

import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, realpath, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

/** Prototype key the Gateway reads Remote method markers from. */
const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'

/** Largest skill file this service reads or writes. */
const MAX_SKILL_BYTES = 512 * 1024

/** Kebab-case skill name the registry accepts. */
const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Split one skill file into frontmatter fields and the remaining body. */
function parseFrontmatter(text) {
  const bom = text.startsWith('\uFEFF')
  const body = bom ? text.slice(1) : text
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(body)
  if (match === null) return { fields: {}, hasFrontmatter: false, bom }
  const fields = {}
  const raw = {}
  let lastKey
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line)
    if (pair !== null) {
      lastKey = pair[1]
      raw[lastKey] = [pair[2]]
      continue
    }
    // A continuation line of a block scalar or a folded plain value.
    if (lastKey !== undefined && /^\s+\S/.test(line)) raw[lastKey].push(line.trim())
  }
  for (const [key, lines] of Object.entries(raw)) {
    const first = lines[0].trim()
    const blockScalar = /^[>|][+-]?$/.test(first)
    if (blockScalar) {
      // The panel does not resolve YAML block scalars; keep the text readable.
      fields[key] = lines.slice(1).join(' ').trim()
      fields[`${key}__block`] = 'yes'
      continue
    }
    let value = first
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
    fields[key] = value
  }
  return { fields, hasFrontmatter: true, bom }
}

/** Interpret one optional invocation flag; undefined keeps the provider default. */
function invocationFlag(value) {
  if (value === undefined) return undefined
  const normalized = String(value).trim().toLowerCase()
  if (['true', 'yes', 'on', '1'].includes(normalized)) return true
  if (['false', 'no', 'off', '0'].includes(normalized)) return false
  return null
}

/** Validate one skill file's frontmatter the way the filesystem provider does. */
function inspectSkillText(text) {
  const { fields, hasFrontmatter, bom } = parseFrontmatter(text)
  const problems = []
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const description = typeof fields.description === 'string' ? fields.description.trim() : ''
  if (bom) problems.push('bom')
  if (!hasFrontmatter) problems.push('missing-frontmatter')
  if (name === '') problems.push('missing-name')
  else if (!SKILL_NAME_PATTERN.test(name)) problems.push('bad-name')
  if (description === '' || fields.description__block !== undefined) {
    if (description === '') problems.push('missing-description')
  }
  // The provider rejects these camelCase spellings with a warning and drops the skill.
  if (fields.disableModelInvocation !== undefined || fields.userInvocable !== undefined) {
    problems.push('legacy-invocation-key')
  }
  const model = invocationFlag(fields['disable-model-invocation'])
  const user = invocationFlag(fields['user-invocable'])
  if (model === null) problems.push('bad-disable-model-invocation')
  if (user === null) problems.push('bad-user-invocable')
  return {
    name,
    description,
    whenToUse: typeof fields.whenToUse === 'string' ? fields.whenToUse.trim() : '',
    modelInvocable: model !== true,
    userInvocable: user !== false,
    problems,
  }
}

/** Whether one path is an existing directory. */
async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

/** Read one directory's direct children, tolerating a missing root. */
async function listDirectory(path) {
  try {
    return await readdir(path, { withFileTypes: true })
  } catch {
    return []
  }
}

/** The project root the filesystem provider would pick: nearest `.git` ancestor. */
function findProjectRoot(start) {
  const resolved = resolve(start)
  let current = resolved
  for (let depth = 0; depth < 64; depth += 1) {
    if (existsSync(join(current, '.git'))) return current
    const parent = dirname(current)
    if (parent === current) return resolved
    current = parent
  }
  return resolved
}

/** The Harness configuration root this Host uses. */
function resolveDshHome() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return resolve(configured.trim())
  return join(homedir(), '.dsh')
}

/** The shared agent-configuration root this Host scans. */
function resolveAgentsHome() {
  const configured = process.env.DSH_AGENTS_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return resolve(configured.trim())
  return join(homedir(), '.agents')
}

/** Every skill root for one working directory, in the provider's rank order. */
function resolveRoots(cwd) {
  const start = typeof cwd === 'string' && cwd.trim() !== '' ? cwd.trim() : process.cwd()
  const projectRoot = findProjectRoot(start)
  return {
    projectRoot,
    dshHome: resolveDshHome(),
    roots: [
      { id: 'project-dsh', scope: 'project', path: join(projectRoot, '.dsh', 'skills') },
      { id: 'project-agents', scope: 'project', path: join(projectRoot, '.agents', 'skills') },
      { id: 'user-dsh', scope: 'user', path: join(resolveDshHome(), 'skills') },
      { id: 'user-agents', scope: 'user', path: join(resolveAgentsHome(), 'skills') },
    ],
  }
}

/** Whether one absolute path sits strictly inside one root. */
function insideRoot(root, target) {
  const rel = relative(resolve(root), target)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

/** The skill root one confined path belongs to. */
function rootOf(roots, target) {
  return roots.find((root) => insideRoot(root.path, target))
}

/**
 * Host service backing the panel's `skillManager` Remote namespace.
 */
export default class SkillManager extends TypertRemoteService {
  /**
   * @param ctx - Host context the service registers on.
   */
  constructor(ctx) {
    super(ctx, 'skillManager', { namespace: 'skillManager' })
  }

  /**
   * Report the skill roots for one working directory.
   * @param request - `{ cwd }` of the Session the panel inspects.
   * @returns the project root, the Harness home, and each root's path and existence.
   */
  async roots(request) {
    const resolved = resolveRoots(request?.cwd)
    const roots = []
    for (const root of resolved.roots) roots.push({ ...root, exists: await isDirectory(root.path) })
    return { projectRoot: resolved.projectRoot, dshHome: resolved.dshHome, roots }
  }

  /**
   * List every skill file under the roots with the frontmatter the provider reads.
   * @param request - `{ cwd }` of the Session the panel inspects.
   * @returns the roots and one entry per discovered skill file.
   */
  async list(request) {
    const resolved = resolveRoots(request?.cwd)
    const roots = []
    const entries = []
    for (const root of resolved.roots) {
      roots.push({ ...root, exists: await isDirectory(root.path) })
      for (const child of await listDirectory(root.path)) {
        if (root.id === 'user-dsh' && child.name === '.system') continue
        if (child.isDirectory()) {
          const filePath = join(root.path, child.name, 'SKILL.md')
          const inspected = await inspectFile(filePath)
          if (inspected !== undefined) {
            entries.push({ ...inspected, rootId: root.id, scope: root.scope, bundling: 'directory', folder: child.name })
          }
          continue
        }
        if (child.isFile() && child.name.endsWith('.md')) {
          const filePath = join(root.path, child.name)
          const inspected = await inspectFile(filePath)
          if (inspected !== undefined) {
            // No `folder` key here: an undefined field is not lossless JSON and
            // would fail result validation at the Remote boundary.
            entries.push({ ...inspected, rootId: root.id, scope: root.scope, bundling: 'file' })
          }
        }
      }
    }
    entries.sort((left, right) => left.name.localeCompare(right.name) || left.path.localeCompare(right.path))
    return { projectRoot: resolved.projectRoot, dshHome: resolved.dshHome, roots, entries }
  }

  /**
   * Read one skill file's text.
   * @param request - `{ cwd, path }` inside a skill root.
   * @returns the text, the file's version (mtime), and its size.
   */
  async read(request) {
    const path = await confine(request?.cwd, request?.path)
    const info = await stat(path).catch(() => undefined)
    if (info === undefined || !info.isFile()) {
      throw new RemoteError('gateway/bad-request', `skill file not found: ${path}`, {})
    }
    if (info.size > MAX_SKILL_BYTES) {
      throw new RemoteError('gateway/bad-request', `skill file is larger than ${String(MAX_SKILL_BYTES)} bytes`, {})
    }
    return { path, text: await readFile(path, 'utf8'), version: info.mtimeMs, bytes: info.size }
  }

  /**
   * Create or replace one skill file.
   * @param request - `{ cwd, path, text, expectedVersion? }`; the version fence refuses a stale save.
   * @returns the written path, size, version, skill name, and any folder-name warning.
   */
  async write(request) {
    const path = await confine(request?.cwd, request?.path)
    const text = request?.text
    if (typeof text !== 'string') throw new RemoteError('gateway/bad-request', 'write requires a text payload', {})
    const bytes = Buffer.byteLength(text, 'utf8')
    if (bytes > MAX_SKILL_BYTES) {
      throw new RemoteError('gateway/bad-request', `skill file would exceed ${String(MAX_SKILL_BYTES)} bytes`, {})
    }
    const inspected = inspectSkillText(text)
    if (inspected.problems.length > 0) {
      throw new RemoteError('gateway/bad-request', `skill frontmatter is not usable: ${inspected.problems.join(', ')}`, {
        problems: inspected.problems,
      })
    }
    const existing = await stat(path).catch(() => undefined)
    if (existing !== undefined && !existing.isFile()) {
      throw new RemoteError('gateway/bad-request', `not a regular file: ${path}`, {})
    }
    // A create (no fence) must never overwrite what it did not read.
    if (existing !== undefined && request?.expectedVersion === undefined) {
      throw new RemoteError('gateway/bad-request', `a skill file already exists at ${path}`, {})
    }
    // An edit whose file vanished is a conflict, not a silent recreate.
    if (existing === undefined && request?.expectedVersion !== undefined) {
      throw new RemoteError('settings/conflict', 'the skill file was removed since it was opened; reopen it', {
        ns: 'skillManager',
        expected: request.expectedVersion,
        actual: 0,
      })
    }
    if (existing !== undefined && request?.expectedVersion !== undefined && existing.mtimeMs !== request.expectedVersion) {
      throw new RemoteError('settings/conflict', 'the skill file changed since it was opened; reopen it', {
        ns: 'skillManager',
        expected: request.expectedVersion,
        actual: existing.mtimeMs,
      })
    }
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, text, 'utf8')
    const written = await stat(path)
    const roots = resolveRoots(request?.cwd).roots
    const root = rootOf(roots, path)
    const warnings = []
    if (root !== undefined && resolve(dirname(path)) !== resolve(root.path) && basename(path) === 'SKILL.md') {
      const folder = basename(dirname(path))
      if (folder !== inspected.name) warnings.push('folder-name-differs')
    }
    return { path, bytes, version: written.mtimeMs, name: inspected.name, warnings }
  }

  /**
   * Remove one skill file and its now-empty bundle directory.
   * @param request - `{ cwd, path }` inside a skill root.
   * @returns whether the file was removed and whether its directory went with it.
   */
  async removeFile(request) {
    const path = await confine(request?.cwd, request?.path)
    const info = await stat(path).catch(() => undefined)
    if (info === undefined) throw new RemoteError('gateway/bad-request', `skill file not found: ${path}`, {})
    if (!info.isFile()) throw new RemoteError('gateway/bad-request', `not a regular file: ${path}`, {})
    await rm(path)
    let removedDirectory = false
    const roots = resolveRoots(request?.cwd).roots
    const root = rootOf(roots, path)
    const parent = dirname(path)
    if (root !== undefined && resolve(parent) !== resolve(root.path)) {
      const rest = await readdir(parent).catch(() => ['?'])
      if (rest.length === 0) removedDirectory = await rmdir(parent).then(() => true, () => false)
    }
    return { path, removed: true, removedDirectory }
  }
}

/** Inspect one candidate file; undefined when it is absent or unreadable. */
async function inspectFile(path) {
  const info = await stat(path).catch(() => undefined)
  if (info === undefined || !info.isFile() || info.size > MAX_SKILL_BYTES) return undefined
  const text = await readFile(path, 'utf8').catch(() => undefined)
  if (text === undefined) return undefined
  const inspected = inspectSkillText(text)
  const fallbackName = basename(path).replace(/\.md$/, '')
  return {
    path,
    name: inspected.name !== '' ? inspected.name : fallbackName,
    description: inspected.description,
    whenToUse: inspected.whenToUse,
    modelInvocable: inspected.modelInvocable,
    userInvocable: inspected.userInvocable,
    problems: inspected.problems,
    version: info.mtimeMs,
    bytes: info.size,
  }
}

/**
 * Reject a path that is not a one-level skill file inside a skill root.
 * @param cwd - the Session working directory the roots resolve from.
 * @param value - caller-supplied path.
 * @returns the absolute, confined path.
 */
async function confine(cwd, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new RemoteError('gateway/bad-request', 'a skill path is required', {})
  }
  const target = resolve(value.trim())
  const roots = resolveRoots(cwd).roots
  const root = rootOf(roots, target)
  if (root === undefined) {
    throw new RemoteError('gateway/bad-request', `path is outside the skill roots: ${target}`, {})
  }
  // Discovery is one level deep and case-sensitive: `<name>/SKILL.md` or `<name>.md`.
  const segments = relative(resolve(root.path), target).split(sep)
  const shapeOk = (segments.length === 2 && segments[1] === 'SKILL.md' && SKILL_NAME_PATTERN.test(segments[0]))
    || (segments.length === 1 && /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(segments[0]))
  if (!shapeOk) {
    throw new RemoteError('gateway/bad-request', 'a skill path must be "<name>/SKILL.md" or "<name>.md" inside a skill root', {})
  }
  if (root.id === 'user-dsh' && segments[0] === '.system') {
    throw new RemoteError('gateway/bad-request', 'the .system skill directory is managed by the Harness', {})
  }
  // A junction under a root could carry the write outside it; compare real paths.
  try {
    const [realRoot, realParent] = await Promise.all([realpath(resolve(root.path)), realpath(dirname(target))])
    if (!insideRoot(realRoot, join(realParent, basename(target))) && realParent !== realRoot) {
      throw new RemoteError('gateway/bad-request', `path escapes the skill root through a link: ${target}`, {})
    }
  } catch (error) {
    if (error instanceof RemoteError) throw error
    // A missing parent directory is fine for a create; a broken link is not.
  }
  return target
}

// Remote method markers the Gateway reads from this Service's prototype: one
// entry per public method. The browser contribution mounts matching descriptors.
Object.defineProperty(SkillManager.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      { method: 'roots', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'list', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'read', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'write', invocation: Object.freeze({ kind: 'direct' }) },
      { method: 'removeFile', invocation: Object.freeze({ kind: 'direct' }) },
    ]),
  }),
})
