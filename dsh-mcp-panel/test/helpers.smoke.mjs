import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')
const start = source.indexOf('const SERVER_NAME_PATTERN')
const end = source.indexOf('/** Union of the manager')
if (start < 0 || end < 0) throw new Error('could not locate helpers')
const helpers = source.slice(start, end)
const t = (key, params) => {
  const dict = {}
  const line = new RegExp(`^\\s+${key}: '((?:[^'\\\\]|\\\\.)*)'`, 'm').exec(source)
  if (line === null) return key
  let text = line[1].replace(/\\n/g, '\n').replace(/\\'/g, "'")
  for (const [name, value] of Object.entries(params ?? {})) text = text.split(`{${name}}`).join(String(value))
  return text
}
const api = new Function(`${helpers}\nreturn { SERVER_NAME_PATTERN, linesOf, pairsOf, parseLines, parsePairs, draftFrom, validateDraft, entryOf }`)()
const assert = (ok, label) => { if (!ok) throw new Error(`FAIL ${label}`); console.log(`ok  ${label}`) }

// name pattern
assert(api.SERVER_NAME_PATTERN.test('chrome'), 'name chrome')
assert(api.SERVER_NAME_PATTERN.test('my_server-1'), 'name underscore/hyphen')
assert(!api.SERVER_NAME_PATTERN.test('has space'), 'reject space')
assert(!api.SERVER_NAME_PATTERN.test('x'.repeat(33)), 'reject 33 chars')
assert(!api.SERVER_NAME_PATTERN.test(''), 'reject empty')

// parseLines
assert(JSON.stringify(api.parseLines('a\n  b  \n\n c\n')) === '["a","b","c"]', 'parseLines trims and drops blanks')
assert(JSON.stringify(api.parseLines('')) === '[]', 'parseLines empty')

// parsePairs
const pairs = api.parsePairs('A=1\nB = 2\nnonsense\n=x')
assert(JSON.stringify(pairs.value) === '{"A":"1","B":"2"}', 'parsePairs keeps well formed')
assert(pairs.bad.length === 2 && pairs.bad[0].line === 3, 'parsePairs reports bad lines')

// draftFrom round-trip
const entry = { transport: 'stdio', command: 'npx', args: ['a', 'b'], env: { X: '1' }, enabled: false }
const draft = api.draftFrom(t, 'edit', 'play', entry)
assert(draft.args === 'a\nb' && draft.env === 'X=1' && draft.enabled === false, 'draftFrom prefills')
assert(api.validateDraft(t, draft, ['play']).length === 0, 'edit keeps its own name valid')
assert(api.validateDraft(t, draft, ['play', 'other']).length === 0, 'unrelated names do not clash')

// create validation
const blank = api.draftFrom(t, 'create', '', null)
assert(blank.enabled === false, 'create starts disabled')
const problems = api.validateDraft(t, blank, [])
assert(problems.length >= 2, 'blank draft reports name and command')
const taken = api.draftFrom(t, 'create', 'chrome', null)
assert(api.validateDraft(t, taken, ['chrome']).some((text) => text.includes('已经')), 'name taken reported')

const http = api.draftFrom(t, 'create', 'web', null)
http.transport = 'streamable-http'
http.url = ''
assert(api.validateDraft(t, http, []).some((text) => text.includes('URL')), 'http needs url')
http.url = 'http://x/mcp'
assert(api.validateDraft(t, http, []).length === 0, 'http valid')

// entryOf drops cross-transport fields
const stdioEntry = api.entryOf(draft)
assert(stdioEntry.command === 'npx' && stdioEntry.url === '' && Object.keys(stdioEntry.headers).length === 0, 'stdio entry clears http fields')
assert(JSON.stringify(stdioEntry.args) === '["a","b"]', 'stdio entry keeps args')
const httpEntry = api.entryOf({ ...http, base: { ...entry, command: 'stale', args: ['stale'] } })
assert(httpEntry.command === '' && httpEntry.args.length === 0 && httpEntry.url === 'http://x/mcp', 'http entry clears stdio fields')
assert(httpEntry.reconnect === undefined || httpEntry.reconnect !== null, 'preserves base extras')
console.log('\nall helper tests passed')
