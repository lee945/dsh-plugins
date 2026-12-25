/**
 * Browser half of the MCP panel bundle.
 *
 * Registers one sidebar panel plus the page it opens in the main column.
 * Version 2.x edits the shared `@deepseek-ai/dsh-mcp-client` rows written by
 * CC Switch through the bundle's own `mcpNativeRows` Host Remote. Connection
 * state is the tools visible in this Host (the shipped manager does not list
 * static client rows), so probe and restart are intentionally not offered.
 */

window.__ModuleLoader__.load({
  id: 'dsh-mcp-panel',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace this panel owns. */
    const NS = 'mcpPanel'
    /** Id shared by the sidebar entry and the main panel it opens. */
    const PANEL_ID = 'mcp-panel'
    /** Remote namespace this bundle's Host half exposes for shared rows. */
    const REMOTE_NS = 'mcpNativeRows'
    /** Package name the contribution registers under. */
    const PACKAGE = 'dsh-mcp-panel'

    const zh = {
      panel: 'MCP',
      title: 'MCP 服务器',
      intro: '编辑和 CC Switch 共用的 DSH MCP 服务器配置，两边改的是同一份原生行',
      refresh: '刷新',
      loading: '正在读取服务器…',
      empty: '还没有配置 MCP 服务器。',
      unavailable: '这里没有可以管理的 MCP 服务器：当前部署没有启用服务器管理功能。',
      mcpAbsent: '服务器管理功能没有加载，暂时读不到状态。',
      readonlyNote: '当前部署的设置为只读，开关暂不可用。',
      foot: '开关会立即生效：开启后它的工具会挂载上来，关闭后随即卸载。',
      nativeFoot: '改动直接写进本 profile 的 dsh-mcp-client 行，并同步到 CC Switch 的 MCP 档案。其他 agent（Claude、Codex…）的配置要等 CC Switch 下次同步才会更新。连接状态来自当前可见的 MCP 工具，不再提供测试和重启。',
      savedArchiveFailed: '已保存到 DSH，但 CC Switch 档案没有同步成功：{message}',
      writeRefused: '这次修改没有被接受，已重新读取当前状态，请再试一次。',
      writeFailed: '修改没有保存：{message}',
      restartFailed: '重启没有成功：{message}',
      streamEnded: '状态流已断开，可点「刷新状态」重连。',
      unmanaged: '由插件注册，无法在这里修改',
      retained: '已移除，清理未完成',
      test: '测试',
      restart: '重启',
      switchLabel: '{name} 启用',
      stateConnected: '已连接 · {count} 个工具',
      stateConnecting: '正在连接…',
      stateConnectingRetry: '正在连接（第 {attempt} 次重试）…',
      stateReconnecting: '等待重连（{attempt}/{max}）',
      stateDisabled: '已停用',
      stateClosed: '已关闭',
      stateWaitingCredentials: '等待凭据',
      stateWaitingTools: '已启用 · 尚未发现工具（连接中或连接失败）',
      stateFailed: '失败：{reason}',
      stateUnknown: '未知',
      stateReasonGaveUp: '重连次数用尽',
      stateReasonReconnectDisabled: '连接断开且未开启自动重连',
      stateReasonUnclosed: '上次连接未确认关闭，需要重启应用',
      stateReasonLoad: '实例启动失败',
      stateReasonCleanup: '清理未完成，需要重启应用',
      probeOk: '连通 · {count} 个工具 · {ms}ms',
      probeOkTruncated: '连通 · 至少 {count} 个工具 · {ms}ms',
      probeFailed: '连接失败（{stage}）：{message}',
      probeFailedBare: '测试失败：{message}',
      probeTimeoutConnected: '测试是另起一个临时进程，整轮只有 10 秒上限（平台固定，改不了）；这一行显示「已连接」，说明服务器本身是好的。',
      probeTimeoutOffline: '测试整轮只有 10 秒上限。stdio 服务器冷启动常超过它；开关挂载给的是 30 秒，建议直接用开关确认。',
      probeSingleSession: '这个服务器同一时间只接受一个客户端连接：它当前已连接，测试会另开一条连接、被服务器拒掉（那个 500 就是它自己回的）。想测试请先停用它。',
      testDisabledConnected: '已连接，无需测试；想单独测试请先停用它',
      stageConnect: '建立连接',
      stageList: '读取工具列表',
      errNameInUse: '这个名字已被另一条同名的服务器配置占用：先在插件页停用那条配置，再在这里开启。',
      errNoReason: '没有返回失败原因',
      create: '新建服务器',
      edit: '编辑',
      remove: '删除',
      confirmRemove: '确认删除',
      removing: '删除中…',
      editorNew: '新建 MCP 服务器',
      editorEdit: '编辑 {name}',
      nameLabel: '名字（字母、数字、下划线、连字符，1–32 字符）',
      nameHint: '名字同时是工具命名空间的前缀，改名字等于换一套工具。',
      nameLockedHint: '这个 server 由 CC Switch 共用，名字固定；要换名字请新建一个再删除旧的。',
      transportLabel: '传输方式',
      transportStdio: '本地进程（stdio）',
      transportHttp: 'HTTP（streamable-http）',
      commandLabel: '命令',
      commandHint: '可执行文件，例如 npx 或 D:\\nodejs\\node.exe',
      argsLabel: '参数（每行一个）',
      envLabel: '环境变量（每行 KEY=VALUE）',
      cwdLabel: '工作目录（留空则用当前目录）',
      urlLabel: 'URL',
      headersLabel: '请求头（每行 KEY=VALUE）',
      enabledLabel: '保存后立即启用',
      save: '保存',
      saving: '保存中…',
      cancel: '取消',
      saved: '已保存',
      removed: '已删除',
      importLocal: '从本地导入',
      importing: '正在导入…',
      importedSome: '已从 CC Switch 本地导入 {count} 个：{names}',
      importedSomeSkipped: '已从 CC Switch 本地导入 {count} 个：{names}；跳过 {skipped} 个不支持的条目',
      importedNone: 'CC Switch 里为 DSH 启用了 {count} 个本地 MCP，它们都已在列表里，没有需要导入的。',
      importFailed: '从本地导入失败：{message}',
      saveFailed: '保存失败：{message}',
      removeFailed: '删除失败：{message}',
      problemName: '名字必须是 1–32 个字母、数字、下划线或连字符',
      problemNameTaken: '已经有同名的服务器了；要改它请点那一行的「编辑」',
      problemCommand: 'stdio 服务器必须填命令',
      problemUrl: 'streamable-http 服务器必须填 URL',
      problemPairs: '第 {line} 行不是 KEY=VALUE 形式：{text}',
      dirtyGuard: '编辑器里有改动：再点一次「编辑」放弃改动并切换。',
      editorProblems: '这份配置会被服务器管理器拒绝：{list}',
      problemSep: '；',
    }

    const en = {
      panel: 'MCP',
      title: 'MCP servers',
      intro: 'Edit the DSH MCP server configuration shared with CC Switch; both sides edit the same native rows',
      refresh: 'Refresh',
      loading: 'Reading servers…',
      empty: 'No MCP server is configured yet.',
      unavailable: 'Nothing to manage here: this deployment does not enable MCP server management.',
      mcpAbsent: 'MCP server management is not loaded, so status cannot be read right now.',
      readonlyNote: 'Settings are read-only in this deployment, so the switches are unavailable.',
      foot: 'A switch applies immediately: turning a server on mounts its tools, turning it off unmounts them.',
      nativeFoot: 'Edits go straight into this profile’s dsh-mcp-client rows and are mirrored into CC Switch’s MCP archive. Other agents (Claude, Codex, …) pick them up on CC Switch’s next sync. Connection state is inferred from the MCP tools visible here; probe and restart are no longer offered.',
      savedArchiveFailed: 'Saved to DSH, but the CC Switch archive could not be updated: {message}',
      writeRefused: 'The change was not accepted; the current state was re-read, so try again.',
      writeFailed: 'The change was not saved: {message}',
      restartFailed: 'Restart failed: {message}',
      streamEnded: 'The status stream closed; use Refresh status to reconnect.',
      unmanaged: 'Registered by a plugin; not editable here',
      retained: 'Removed; cleanup still pending',
      test: 'Test',
      restart: 'Restart',
      switchLabel: 'Enable {name}',
      stateConnected: 'Connected · {count} tools',
      stateConnecting: 'Connecting…',
      stateConnectingRetry: 'Connecting (retry {attempt})…',
      stateReconnecting: 'Reconnecting ({attempt}/{max})',
      stateDisabled: 'Disabled',
      stateClosed: 'Closed',
      stateWaitingCredentials: 'Waiting for credentials',
      stateWaitingTools: 'Enabled · no tools seen yet (connecting or failed)',
      stateFailed: 'Failed: {reason}',
      stateUnknown: 'Unknown',
      stateReasonGaveUp: 'reconnect attempts exhausted',
      stateReasonReconnectDisabled: 'connection lost with auto-reconnect off',
      stateReasonUnclosed: 'the previous connection was not confirmed closed; restart the app',
      stateReasonLoad: 'the instance failed to start',
      stateReasonCleanup: 'cleanup is incomplete; restart the app',
      probeOk: 'Reachable · {count} tools · {ms}ms',
      probeOkTruncated: 'Reachable · at least {count} tools · {ms}ms',
      probeFailed: 'Connection failed ({stage}): {message}',
      probeFailedBare: 'Test failed: {message}',
      probeTimeoutConnected: 'A test launches a separate short-lived process and the whole round is capped at 10 s (fixed by the platform); this row says Connected, so the server itself is fine.',
      probeTimeoutOffline: 'A test round is capped at 10 s. A stdio server usually needs longer to start; mounting it through the switch gets 30 s, so confirm with the switch instead.',
      probeSingleSession: 'This server accepts one client connection at a time: it is already connected, so a test opens a second one and the server refuses it (that 500 comes from the server). Disable it first if you want to test.',
      testDisabledConnected: 'Already connected, so there is nothing to test; disable it first to test it on its own',
      stageConnect: 'connecting',
      stageList: 'listing tools',
      errNameInUse: 'Another configuration already owns this name: disable that one on the Plugins page, then enable it here.',
      errNoReason: 'no failure reason was returned',
      create: 'New server',
      edit: 'Edit',
      remove: 'Delete',
      confirmRemove: 'Confirm delete',
      removing: 'Deleting…',
      editorNew: 'New MCP server',
      editorEdit: 'Edit {name}',
      nameLabel: 'Name (letters, digits, underscore, hyphen; 1–32 characters)',
      nameHint: 'The name also prefixes the tool namespace, so renaming means a different set of tools.',
      nameLockedHint: 'This server is shared with CC Switch, so its name is fixed; create a new server and delete the old one if you need a new name.',
      transportLabel: 'Transport',
      transportStdio: 'Local process (stdio)',
      transportHttp: 'HTTP (streamable-http)',
      commandLabel: 'Command',
      commandHint: 'An executable such as npx, or a full path',
      argsLabel: 'Arguments (one per line)',
      envLabel: 'Environment (KEY=VALUE per line)',
      cwdLabel: 'Working directory (blank uses the current one)',
      urlLabel: 'URL',
      headersLabel: 'Request headers (KEY=VALUE per line)',
      enabledLabel: 'Enable right after saving',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      saved: 'Saved',
      removed: 'Deleted',
      importLocal: 'Import from local',
      importing: 'Importing…',
      importedSome: 'Imported {count} from CC Switch: {names}',
      importedSomeSkipped: 'Imported {count} from CC Switch: {names}; skipped {skipped} unsupported entries',
      importedNone: 'CC Switch has {count} local MCP servers enabled for DSH, and all are already listed; nothing to import.',
      importFailed: 'Import from local failed: {message}',
      saveFailed: 'Could not save: {message}',
      removeFailed: 'Could not delete: {message}',
      problemName: 'The name must be 1–32 letters, digits, underscores, or hyphens',
      problemNameTaken: 'A server with that name already exists; use Edit on that row to change it',
      problemCommand: 'A stdio server needs a command',
      problemUrl: 'A streamable-http server needs a URL',
      problemPairs: 'Line {line} is not KEY=VALUE: {text}',
      dirtyGuard: 'The editor holds changes: click Edit on that row again to discard them and switch.',
      editorProblems: 'The server manager would refuse this configuration: {list}',
      problemSep: '; ',
    }

    const CSS = `
.mcpp-page{display:flex;flex-direction:column;box-sizing:border-box;height:100%;overflow-y:auto;padding:0 clamp(24px,4vw,48px) 48px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.mcpp-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:16px;width:100%;max-width:960px;margin:0 auto;padding-top:28px}
.mcpp-headMain{min-width:0}
.mcpp-title{margin:0;font-size:20px;line-height:28px;font-weight:500}
.mcpp-intro{margin:4px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.mcpp-body{display:flex;flex-direction:column;gap:16px;width:100%;max-width:960px;margin:24px auto 0}
.mcpp-list{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.mcpp-row{padding:16px 2px;border-bottom:0.5px solid var(--dsw-alias-border-l2)}
.mcpp-row:last-child{border-bottom:0}
.mcpp-rowLine{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-width:0}
.mcpp-rowMain{display:flex;flex:1 1 220px;flex-direction:column;gap:2px;min-width:0}
.mcpp-name{font-size:13.5px;line-height:20px;font-weight:500;overflow-wrap:anywhere}
.mcpp-row[data-on='false'] .mcpp-name{color:var(--dsw-alias-label-secondary)}
.mcpp-meta{display:block;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcpp-state{display:inline-flex;flex:none;align-items:center;gap:6px;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mcpp-dot{flex:none;width:6px;height:6px;border-radius:50%;background:currentColor}
.mcpp-state[data-tone='ok']{color:var(--dsw-alias-state-success-primary)}
.mcpp-state[data-tone='warn']{color:var(--dsw-alias-state-warn-primary)}
.mcpp-state[data-tone='error']{color:var(--dsw-alias-state-error-primary)}
.mcpp-state[data-tone='idle']{color:var(--dsw-alias-label-tertiary)}
.mcpp-actions{display:inline-flex;flex:none;align-items:center;gap:8px}
.mcpp-button{height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:20px;cursor:pointer}
.mcpp-button[data-busy='true']{color:var(--dsw-alias-label-tertiary)}
.mcpp-button:disabled{opacity:0.5;cursor:default}
@media (hover:hover){.mcpp-button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary)}}
.mcpp-button:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mcpp-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:10px;background:var(--dsw-alias-border-l4);cursor:pointer;transition:background 140ms ease}
.mcpp-switch[data-on='true']{background:var(--dsw-alias-state-business-primary)}
.mcpp-switch:disabled{opacity:0.5;cursor:default}
.mcpp-switch:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.mcpp-switchKnob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-base);transition:transform 140ms ease}
.mcpp-switch[data-on='true'] .mcpp-switchKnob{transform:translateX(16px)}
.mcpp-detail{margin:6px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.mcpp-detail[data-tone='error']{color:var(--dsw-alias-state-error-primary)}
.mcpp-detail[data-tone='warn']{color:var(--dsw-alias-state-warn-primary)}
.mcpp-notice{margin:0;padding:8px 12px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:18px}
.mcpp-notice[data-tone='error']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.mcpp-empty{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary)}
.mcpp-foot{width:100%;max-width:960px;margin:16px auto 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.mcpp-editor{display:flex;flex-direction:column;gap:12px;padding:16px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1)}
.mcpp-editorHead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.mcpp-editorTitle{margin:0;font-size:14px;line-height:20px;font-weight:500}
.mcpp-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.mcpp-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.mcpp-hint{margin:0;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.mcpp-input,.mcpp-textarea,.mcpp-select{box-sizing:border-box;width:100%;padding:5px 8px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:18px}
.mcpp-textarea{min-height:60px;resize:vertical;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px}
.mcpp-input:focus-visible,.mcpp-textarea:focus-visible,.mcpp-select:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mcpp-check{display:flex;align-items:center;gap:6px;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.mcpp-problem{margin:0;padding:8px 12px;border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:12.5px;line-height:18px}
.mcpp-button[data-tone='danger']{color:var(--dsw-alias-state-error-primary)}
@media (prefers-reduced-motion:reduce){.mcpp-switch,.mcpp-switchKnob{transition:none}}
`

    /** Read a diagnostic out of anything thrown or rejected. */
    function messageOf(error) {
      if (error instanceof Error) return error.message
      return String(error)
    }

    /** Turn a Host diagnostic into something a person can act on. */
    function explain(t, text) {
      if (typeof text !== 'string' || text === '') return undefined
      if (/already in use/i.test(text)) return t('errNameInUse')
      return text
    }

    /** Snapshot store the panel renders through; every update replaces the object. */
    function createStore() {
      let state = {
        servers: [],
        configServers: {},
        ns: undefined,
        writable: false,
        configPhase: 'loading',
        watchPhase: 'loading',
        refreshing: false,
        error: null,
        notice: null,
        busy: {},
        probes: {},
        editor: null,
        confirming: null,
        removing: null,
        saving: false,
        importing: false,
      }
      const listeners = new Set()
      const store = {
        getSnapshot: () => state,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set(patch) {
          state = { ...state, ...patch }
          for (const listener of listeners) listener()
        },
        setBusy(name, kind) {
          store.set({ busy: { ...state.busy, [name]: kind } })
        },
        clearBusy(name) {
          const busy = { ...state.busy }
          delete busy[name]
          store.set({ busy })
        },
        setProbe(name, value) {
          store.set({ probes: { ...state.probes, [name]: value } })
        },
        setEditorDirty(dirty) {
          if (state.editor === null) return
          if (state.editor.dirty === dirty) return
          store.set({ editor: { ...state.editor, dirty } })
        },
      }
      return store
    }

    /** Subscribe a component to a store without relying on a specific React minor. */
    function useStore(store) {
      const [snapshot, setSnapshot] = React.useState(store.getSnapshot())
      React.useEffect(() => {
        const sync = () => setSnapshot((previous) => {
          const next = store.getSnapshot()
          return next === previous ? previous : next
        })
        sync()
        return store.subscribe(sync)
      }, [store])
      return snapshot
    }

    /**
     * Project one manager status onto a tone and a sentence.
     * @param t - bound translate function.
     * @param status - the manager's status union for one server.
     */
    function statusView(t, status) {
      if (status === undefined || status === null) return { tone: 'idle', text: t('stateUnknown') }
      switch (status.state) {
        case 'connected':
          return { tone: 'ok', text: t('stateConnected', { count: status.toolCount }) }
        case 'connecting':
          return {
            tone: 'warn',
            text: status.attempt > 0 ? t('stateConnectingRetry', { attempt: status.attempt }) : t('stateConnecting'),
          }
        case 'reconnecting':
          return {
            tone: 'warn',
            text: t('stateReconnecting', { attempt: status.attempt, max: status.maxAttempts }),
            detail: explain(t, status.lastError),
          }
        case 'waiting-tools':
          return { tone: 'warn', text: t('stateWaitingTools') }
        case 'disabled':
          return { tone: 'idle', text: t('stateDisabled') }
        case 'closed':
          return { tone: 'idle', text: t('stateClosed') }
        case 'waiting-credentials':
          return { tone: 'warn', text: t('stateWaitingCredentials'), detail: explain(t, status.lastError) }
        case 'failed': {
          const reasons = {
            'gave-up': 'stateReasonGaveUp',
            'reconnect-disabled': 'stateReasonReconnectDisabled',
            'unclosed-generation': 'stateReasonUnclosed',
            load: 'stateReasonLoad',
            cleanup: 'stateReasonCleanup',
          }
          const key = reasons[String(status.reason)]
          return {
            tone: 'error',
            text: t('stateFailed', { reason: key === undefined ? String(status.reason) : t(key) }),
            detail: explain(t, status.lastError ?? status.result?.cleanupError),
          }
        }
        default:
          return { tone: 'idle', text: String(status.state ?? '?') }
      }
    }

    /** One-line description of how a managed server is reached. */
    function entryMeta(t, entry) {
      if (entry === undefined) return t('unmanaged')
      if (entry.transport === 'streamable-http') return `http · ${String(entry.url ?? '')}`
      const argv = Array.isArray(entry.args) ? entry.args.map(String) : []
      return ['stdio', String(entry.command ?? ''), ...argv].join(' ').trim()
    }

    /** Server names are also tool namespaces, so the manager keeps them to this alphabet. */
    const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

    /** Render an argument list as one entry per line. */
    function linesOf(list) {
      return Array.isArray(list) ? list.map(String).join('\n') : ''
    }

    /** Render a string dictionary as `KEY=VALUE` lines. */
    function pairsOf(dict) {
      if (dict === null || typeof dict !== 'object') return ''
      return Object.entries(dict).map(([key, value]) => `${key}=${String(value)}`).join('\n')
    }

    /** Split an argument textarea into values, ignoring blank lines. */
    function parseLines(text) {
      return String(text ?? '')
        .split(/\r?\n/)
        .map((raw) => raw.trim())
        .filter((value) => value !== '')
    }

    /** Split a `KEY=VALUE` textarea into a dictionary plus the lines that do not parse. */
    function parsePairs(text) {
      const value = {}
      const bad = []
      String(text ?? '').split(/\r?\n/).forEach((raw, index) => {
        const line = raw.trim()
        if (line === '') return
        const at = line.indexOf('=')
        if (at <= 0) {
          bad.push({ line: index + 1, text: line })
          return
        }
        value[line.slice(0, at).trim()] = line.slice(at + 1).trim()
      })
      return { value, bad }
    }

    /** A new draft, prefilled from an existing entry when one was given. */
    function draftFrom(t, mode, name, entry) {
      const source = entry === null || typeof entry !== 'object' ? {} : entry
      return {
        key: `${mode}:${name}`,
        mode,
        originalName: mode === 'edit' ? name : '',
        base: source,
        name,
        transport: source.transport === 'streamable-http' ? 'streamable-http' : 'stdio',
        command: String(source.command ?? ''),
        args: linesOf(source.args),
        env: pairsOf(source.env),
        cwd: String(source.cwd ?? ''),
        url: String(source.url ?? ''),
        headers: pairsOf(source.headers),
        // A new entry starts disabled: adding a configuration must not spawn a
        // process before the user asks for it, which is how this panel treats
        // every other server.
        enabled: mode === 'create' ? false : source.enabled !== false,
      }
    }

    /**
     * Client-side mirror of every rule the manager enforces on a write.
     * @returns the problem keys; an empty list means the write may proceed.
     */
    function validateDraft(t, draft, names) {
      const problems = []
      const name = draft.name.trim()
      if (!SERVER_NAME_PATTERN.test(name)) problems.push(t('problemName'))
      else if (names.includes(name) && !(draft.mode === 'edit' && draft.originalName === name)) problems.push(t('problemNameTaken'))
      if (draft.transport === 'stdio') {
        if (draft.command.trim() === '') problems.push(t('problemCommand'))
      } else if (draft.url.trim() === '') {
        problems.push(t('problemUrl'))
      }
      for (const entry of parsePairs(draft.env).bad) problems.push(t('problemPairs', { line: entry.line, text: entry.text }))
      for (const entry of parsePairs(draft.headers).bad) problems.push(t('problemPairs', { line: entry.line, text: entry.text }))
      return problems
    }

    /** Build the configuration entry one draft describes. */
    function entryOf(draft) {
      // Defaults live on the Host schema, but writing the empty cross-transport
      // fields explicitly keeps a renamed transport from carrying stale values.
      const base = { ...(draft.base ?? {}) }
      const entry = {
        ...base,
        transport: draft.transport,
        enabled: draft.enabled === true,
        command: '',
        args: [],
        env: {},
        cwd: '',
        url: '',
        headers: {},
      }
      if (draft.transport === 'stdio') {
        entry.command = draft.command.trim()
        entry.args = parseLines(draft.args)
        entry.env = parsePairs(draft.env).value
        entry.cwd = draft.cwd.trim()
      } else {
        entry.url = draft.url.trim()
        entry.headers = parsePairs(draft.headers).value
      }
      return entry
    }

    /** Union of the manager's live view and the configured entries, by name. */
    function collectRows(state) {
      const order = []
      const seen = new Set()
      for (const server of state.servers) {
        if (server && typeof server.name === 'string' && !seen.has(server.name)) {
          seen.add(server.name)
          order.push(server.name)
        }
      }
      for (const name of Object.keys(state.configServers)) {
        if (!seen.has(name)) {
          seen.add(name)
          order.push(name)
        }
      }
      order.sort()
      const byName = new Map(state.servers.map((server) => [server.name, server]))
      return order.map((name) => ({
        name,
        entry: state.configServers[name],
        status: byName.get(name)?.status,
        configured: byName.get(name)?.configured !== false,
      }))
    }

    /**
     * The panel plugin body.
     * @param ctx - the browser plugin context.
     */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'mcp-panel: dictionaries')
      const t = ctx.locale.bind(NS)
      const store = createStore()
      const zod = require('zod')
      // The panel mounts its own Remote namespace; nothing in the shipped assembly
      // serves these profile rows.
      let mountPromise = null
      let mountDisposer = null
      let mountFailure = null
      const jsonAny = () => ({ mode: 'strict', typeSymbol: `${PACKAGE}#json`, create: () => zod.any(), jsonSchema: {} })
      const endpoint = (method) => ({
        id: `${PACKAGE}#${REMOTE_NS}/${method}`,
        namespace: REMOTE_NS,
        service: REMOTE_NS,
        method,
        implementation: method,
        invocation: { kind: 'direct' },
        parameters: [{ name: 'request', wire: 'request', source: 'json', codec: jsonAny(), strictCodec: jsonAny() }],
        cancellation: { parameter: 'signal' },
        result: jsonAny(),
      })
      const createContribution = () => ({
        package: PACKAGE,
        descriptors: ['list', 'save', 'setEnabled', 'removeRow', 'importLocal'].map(endpoint),
      })
      const mount = () => {
        mountPromise = (async () => {
          try {
            mountDisposer = await ctx.remote.$mount(createContribution())
            mountFailure = null
            return mountDisposer
          } catch (error) {
            mountFailure = messageOf(error)
            throw error
          }
        })()
        return mountPromise
      }
      const mounted = mount()
      ctx.effect(() => () => {
        void mounted.then(() => { if (mountDisposer !== null) void mountDisposer() }, () => {})
      }, 'mcp-panel: remote contribution')
      /** One Host call, unwrapped. Retries the mount once after a carrier reset. */
      const call = async (method, request) => {
        try { await mounted } catch { await mount() }
        // `ctx.get` avoids the injection guard: this namespace is mounted by this
        // plugin itself and cannot be listed in `inject`.
        let namespace = ctx.get === undefined ? undefined : ctx.get(`remote.${REMOTE_NS}`)
        if (namespace === undefined) {
          try { namespace = ctx.remote[REMOTE_NS] } catch { /* guarded sub-service access */ }
        }
        if (namespace === undefined) throw new Error(`remote namespace ${REMOTE_NS} is not mounted${mountFailure === null ? '' : `: ${mountFailure}`}`)
        if (typeof namespace[method] !== 'function') throw new Error(`remote method ${REMOTE_NS}/${method} is not mounted`)
        let response
        try { response = await namespace[method](request) } catch (error) { throw new Error(`${method}: ${messageOf(error)}`) }
        if (response !== null && typeof response === 'object' && response.ok === true) return response.value
        const failure = response !== null && typeof response === 'object' ? response.error : undefined
        throw new Error(failure === undefined ? 'the Host call failed' : String(failure.message))
      }
      const rowsApi = () => ({
        list: () => call('list', {}),
        save: (request) => call('save', request),
        setEnabled: (request) => call('setEnabled', request),
        remove: (request) => call('removeRow', request),
        importLocal: () => call('importLocal', {}),
      })
      let refreshRunning
      let disposed = false

      const applySnapshot = (result) => {
        if (disposed) return
        if (result === undefined || result === null || result.ok !== true) {
          store.set({
            configPhase: 'unavailable',
            watchPhase: 'error',
            refreshing: false,
            error: result?.message ?? t('unavailable'),
          })
          return
        }
        store.set({
          configPhase: 'ready',
          watchPhase: 'ready',
          ns: 'mcp-native-rows',
          configServers: result.servers !== null && typeof result.servers === 'object' ? result.servers : {},
          servers: Array.isArray(result.statuses) ? result.statuses : [],
          writable: result.writable === true,
          refreshing: false,
          error: result.ok === true ? null : result.message,
        })
      }

      const syncConfig = async (manual) => {
        if (manual === true) store.set({ refreshing: true })
        const api = rowsApi()
        if (api === undefined || typeof api.list !== 'function') {
          store.set({
            configPhase: 'unavailable',
            refreshing: false,
            error: t('unavailable'),
          })
          return undefined
        }
        try {
          const result = await api.list()
          applySnapshot(result)
          return result
        } catch (error) {
          if (!disposed) {
            store.set({
              configPhase: 'unavailable',
              refreshing: false,
              error: t('writeFailed', { message: messageOf(error) }),
            })
          }
          return undefined
        }
      }

      const refresh = () => {
        if (refreshRunning !== undefined) return refreshRunning
        refreshRunning = syncConfig(true).finally(() => { refreshRunning = undefined })
        return refreshRunning
      }

      /** Show the archive warning alongside an otherwise successful write. */
      const noticeFor = (result, okKey) => {
        if (result?.archive?.synced === false) {
          return { tone: 'warn', text: t('savedArchiveFailed', { message: String(result.archive.message ?? '') }) }
        }
        return { tone: 'ok', text: t(okKey) }
      }

      const importLocal = async () => {
        const api = rowsApi()
        if (api === undefined || typeof api.importLocal !== 'function') return
        store.set({ notice: null, confirming: null, importing: true })
        try {
          const result = await api.importLocal()
          applySnapshot(result)
          const imported = Array.isArray(result?.imported) ? result.imported : []
          const skipped = Array.isArray(result?.skipped) ? result.skipped.length : 0
          if (imported.length > 0) {
            const message = skipped > 0
              ? t('importedSomeSkipped', { count: imported.length, names: imported.join('、'), skipped })
              : t('importedSome', { count: imported.length, names: imported.join('、') })
            const warning = result?.archive?.synced === false
              ? ` ${t('savedArchiveFailed', { message: String(result.archive.message ?? '') })}`
              : ''
            store.set({ notice: { tone: result?.archive?.synced === false ? 'warn' : 'ok', text: message + warning } })
          } else {
            store.set({
              notice: {
                tone: skipped > 0 ? 'warn' : 'ok',
                text: t('importedNone', { count: Number(result?.available) || 0 }),
              },
            })
          }
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('importFailed', { message: messageOf(error) }) } })
        } finally {
          store.set({ importing: false })
        }
      }

      const setEnabled = async (name, enabled) => {
        const api = rowsApi()
        if (api === undefined || typeof api.setEnabled !== 'function') return
        store.set({ notice: null, confirming: null })
        store.setBusy(name, 'toggle')
        try {
          const result = await api.setEnabled({ name, enabled })
          applySnapshot(result)
          store.set({ notice: result?.archive?.synced === false ? noticeFor(result, 'saved') : null })
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('writeFailed', { message: messageOf(error) }) } })
          await syncConfig()
        } finally {
          store.clearBusy(name)
        }
      }

      /** Open the editor on a blank draft. */
      const startCreate = () => {
        store.set({ notice: null, confirming: null, editor: draftFrom(t, 'create', '', null) })
      }

      /** Open the editor on one configured entry, guarding unsaved changes. */
      const startEdit = (name) => {
        const state = store.getSnapshot()
        const entry = state.configServers[name]
        if (entry === undefined || typeof entry !== 'object') return
        if (state.editor !== null && state.editor.dirty === true && state.editor.originalName !== name && state.confirming !== name) {
          store.set({ confirming: name, notice: { tone: 'info', text: t('dirtyGuard') } })
          return
        }
        store.set({ notice: null, confirming: null, editor: draftFrom(t, 'edit', name, entry) })
      }

      const closeEditor = () => { store.set({ editor: null }) }

      /** Write the draft into the shared mcp-client row; the Host mirrors it to CC Switch's archive. */
      const saveEditor = async (draft) => {
        const state = store.getSnapshot()
        if (state.writable !== true) return
        const api = rowsApi()
        if (api === undefined || typeof api.save !== 'function') return
        const name = draft.name.trim()
        if (validateDraft(t, draft, Object.keys(state.configServers)).length > 0) return
        const entry = entryOf(draft)
        store.set({ notice: null, saving: true })
        try {
          const result = await api.save({
            mode: draft.mode,
            originalName: draft.originalName,
            name,
            enabled: draft.enabled === true,
            config: entry,
          })
          applySnapshot(result)
          store.set({ editor: null, notice: noticeFor(result, 'saved') })
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('saveFailed', { message: messageOf(error) }) } })
          await syncConfig()
        } finally {
          store.set({ saving: false })
        }
      }

      /** Two-step delete: the first click arms the row, the second removes the DSH row. */
      const removeServer = async (name) => {
        const state = store.getSnapshot()
        if (state.writable !== true) return
        const api = rowsApi()
        if (api === undefined || typeof api.remove !== 'function') return
        if (state.confirming !== name) {
          store.set({ confirming: name, notice: { tone: 'info', text: t('confirmRemove', { name }) } })
          return
        }
        store.set({ notice: null, removing: name, confirming: null })
        try {
          const result = await api.remove({ name })
          applySnapshot(result)
          if (store.getSnapshot().editor !== null && store.getSnapshot().editor.originalName === name) {
            store.set({ editor: null })
          }
          store.set({ notice: noticeFor(result, 'removed') })
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('removeFailed', { message: messageOf(error) }) } })
          await syncConfig()
        } finally {
          store.set({ removing: null })
        }
      }

      ctx.effect(() => {
        disposed = false
        void refresh()
        const timer = setInterval(() => { void refresh() }, 2000)
        return () => {
          disposed = true
          clearInterval(timer)
        }
      }, 'mcp-panel: shared rows polling')
      ctx.effect(() => ctx.on('connection/reset', () => {
        void refresh()
      }), 'mcp-panel: reconnect')

      /**
       * The configuration form. It keeps its own draft so typing does not
       * re-render the list, and reports "dirty" so switching rows can warn.
       */
      function Editor({ draft }) {
        const [form, setForm] = React.useState({
          name: draft.name,
          transport: draft.transport,
          command: draft.command,
          args: draft.args,
          env: draft.env,
          cwd: draft.cwd,
          url: draft.url,
          headers: draft.headers,
          enabled: draft.enabled,
        })
        const [touched, setTouched] = React.useState(false)
        const nameRef = React.useRef(null)
        const state = useStore(store)
        React.useEffect(() => {
          nameRef.current?.focus()
          nameRef.current?.select()
        }, [])
        const current = { ...draft, ...form }
        const problems = validateDraft(t, current, Object.keys(state.configServers))
        const update = (patch) => {
          setForm((previous) => ({ ...previous, ...patch }))
          if (!touched) {
            setTouched(true)
            store.setEditorDirty(true)
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeEditor()
            return
          }
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            void saveEditor(current)
          }
        }
        return h('section', { className: 'mcpp-editor', onKeyDown, 'aria-label': draft.mode === 'create' ? t('editorNew') : t('editorEdit', { name: draft.originalName }) },
          h('div', { className: 'mcpp-editorHead' },
            h('h3', { className: 'mcpp-editorTitle' },
              draft.mode === 'create' ? t('editorNew') : t('editorEdit', { name: draft.originalName })),
            h('div', { className: 'mcpp-actions' },
              h('button', { type: 'button', className: 'mcpp-button', onClick: closeEditor }, t('cancel')),
              h('button', {
                type: 'button',
                className: 'mcpp-button',
                'data-busy': state.saving ? 'true' : 'false',
                disabled: state.saving || problems.length > 0,
                onClick: () => { void saveEditor(current) },
              }, state.saving ? t('saving') : t('save')))
          ),
          h('label', { className: 'mcpp-field' },
            h('span', { className: 'mcpp-label' }, t('nameLabel')),
            h('input', {
              ref: nameRef,
              type: 'text',
              className: 'mcpp-input',
              value: form.name,
              spellCheck: false,
              autoComplete: 'off',
              readOnly: draft.mode === 'edit',
              onChange: (event) => update({ name: event.target.value }),
            }),
            h('p', { className: 'mcpp-hint' }, t(draft.mode === 'edit' ? 'nameLockedHint' : 'nameHint'))
          ),
          h('label', { className: 'mcpp-field' },
            h('span', { className: 'mcpp-label' }, t('transportLabel')),
            h('select', {
              className: 'mcpp-select',
              value: form.transport,
              onChange: (event) => update({ transport: event.target.value }),
            },
            h('option', { value: 'stdio' }, t('transportStdio')),
            h('option', { value: 'streamable-http' }, t('transportHttp')))
          ),
          form.transport === 'stdio'
            ? h(React.Fragment, null,
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('commandLabel')),
                h('input', {
                  type: 'text',
                  className: 'mcpp-input',
                  value: form.command,
                  spellCheck: false,
                  onChange: (event) => update({ command: event.target.value }),
                }),
                h('p', { className: 'mcpp-hint' }, t('commandHint'))
              ),
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('argsLabel')),
                h('textarea', {
                  className: 'mcpp-textarea',
                  value: form.args,
                  spellCheck: false,
                  onChange: (event) => update({ args: event.target.value }),
                })
              ),
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('envLabel')),
                h('textarea', {
                  className: 'mcpp-textarea',
                  value: form.env,
                  spellCheck: false,
                  onChange: (event) => update({ env: event.target.value }),
                })
              ),
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('cwdLabel')),
                h('input', {
                  type: 'text',
                  className: 'mcpp-input',
                  value: form.cwd,
                  spellCheck: false,
                  onChange: (event) => update({ cwd: event.target.value }),
                })
              )
            )
            : h(React.Fragment, null,
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('urlLabel')),
                h('input', {
                  type: 'text',
                  className: 'mcpp-input',
                  value: form.url,
                  spellCheck: false,
                  onChange: (event) => update({ url: event.target.value }),
                })
              ),
              h('label', { className: 'mcpp-field' },
                h('span', { className: 'mcpp-label' }, t('headersLabel')),
                h('textarea', {
                  className: 'mcpp-textarea',
                  value: form.headers,
                  spellCheck: false,
                  onChange: (event) => update({ headers: event.target.value }),
                })
              )
            ),
          h('label', { className: 'mcpp-check' },
            h('input', {
              type: 'checkbox',
              checked: form.enabled,
              onChange: (event) => update({ enabled: event.target.checked }),
            }),
            t('enabledLabel')
          ),
          problems.length === 0
            ? null
            : h('p', { className: 'mcpp-problem', role: 'alert' },
              t('editorProblems', { list: problems.join(t('problemSep')) }))
        )
      }

      function ServerRow({ row }) {
        const state = store.getSnapshot()
        const configReady = state.configPhase === 'ready'
        const status = statusView(t, row.status)
        const enabled = row.entry !== undefined
          ? row.entry.enabled !== false
          : configReady ? true : undefined
        const busy = state.busy[row.name]
        const editable = row.entry !== undefined && configReady
        const retained = row.configured === false
        const confirming = state.confirming === row.name
        const removing = state.removing === row.name
        const meta = row.entry !== undefined
          ? entryMeta(t, row.entry)
          : retained ? t('retained') : configReady ? t('unmanaged') : t('loading')
        const failedDetail = status.tone === 'error' ? status.detail : undefined
        return h('li', {
          className: 'mcpp-row',
          'data-on': enabled === false ? 'false' : 'true',
        },
        h('div', { className: 'mcpp-rowLine' },
          h('div', { className: 'mcpp-rowMain' },
            h('span', { className: 'mcpp-name' }, row.name),
            h('span', { className: 'mcpp-meta', title: meta }, meta)
          ),
          h('span', { className: 'mcpp-state', 'data-tone': status.tone },
            h('span', { className: 'mcpp-dot' }),
            status.text
          ),
          h('div', { className: 'mcpp-actions' },
            editable && state.writable === true
              ? h('button', {
                type: 'button',
                className: 'mcpp-button',
                'aria-label': `${t('edit')} · ${row.name}`,
                disabled: busy !== undefined,
                onClick: () => { startEdit(row.name) },
              }, t('edit'))
              : null,
            editable && state.writable === true
              ? h('button', {
                type: 'button',
                className: 'mcpp-button',
                'data-tone': 'danger',
                'aria-label': `${confirming ? t('confirmRemove') : t('remove')} · ${row.name}`,
                disabled: busy !== undefined || removing,
                onClick: () => { void removeServer(row.name) },
              }, removing ? t('removing') : confirming ? t('confirmRemove') : t('remove'))
              : null,
            h('button', {
              type: 'button',
              className: 'mcpp-switch',
              role: 'switch',
              'aria-checked': enabled === true ? 'true' : 'false',
              'aria-busy': busy === 'toggle' ? 'true' : 'false',
              'aria-label': t('switchLabel', { name: row.name }),
              'data-on': enabled === true ? 'true' : 'false',
              disabled: !editable || busy !== undefined || state.writable !== true,
              onClick: () => { void setEnabled(row.name, enabled !== true) },
            }, h('span', { className: 'mcpp-switchKnob' }))
          )
        ),
        failedDetail !== undefined
          ? h('p', { className: 'mcpp-detail', 'data-tone': 'error' }, failedDetail)
          : null
        )
      }

      function McpPanel() {
        const state = useStore(store)
        const rows = collectRows(state)
        const busyEmpty = state.watchPhase === 'loading' && rows.length === 0
        return h(React.Fragment, null,
          h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
          h('div', { className: 'mcpp-page' },
            h('header', { className: 'mcpp-head' },
              h('div', { className: 'mcpp-headMain' },
                h('h2', { className: 'mcpp-title' }, t('title')),
                h('p', { className: 'mcpp-intro' }, t('intro'))
              ),
              h('div', { className: 'mcpp-actions' },
                h('button', {
                  type: 'button',
                  className: 'mcpp-button',
                  'aria-busy': state.refreshing ? 'true' : 'false',
                  disabled: state.refreshing,
                  onClick: refresh,
                }, t('refresh')),
                h('button', {
                  type: 'button',
                  className: 'mcpp-button',
                  disabled: state.configPhase !== 'ready' || state.writable !== true || state.saving || state.importing === true,
                  onClick: () => { void importLocal() },
                }, state.importing === true ? t('importing') : t('importLocal')),
                h('button', {
                  type: 'button',
                  className: 'mcpp-button',
                  disabled: state.configPhase !== 'ready' || state.writable !== true || state.saving || state.importing === true,
                  onClick: startCreate,
                }, t('create'))
              )
            ),
            h('div', { className: 'mcpp-body' },
              state.notice === null ? null : h('p', {
                className: 'mcpp-notice',
                'data-tone': state.notice.tone,
                role: state.notice.tone === 'error' ? 'alert' : 'status',
              }, state.notice.text),
              state.configPhase === 'unavailable'
                ? h('p', { className: 'mcpp-empty' }, t('unavailable'))
                : h(React.Fragment, null,
                  state.editor === null
                    ? null
                    : h(Editor, { key: state.editor.key, draft: state.editor }),
                  busyEmpty
                    ? h('p', { className: 'mcpp-empty' }, t('loading'))
                    : rows.length === 0
                      ? h('p', { className: 'mcpp-empty' }, t('empty'))
                      : h('ul', { className: 'mcpp-list' },
                        rows.map((row) => h(ServerRow, { key: row.name, row }))
                      )
                ),
              state.configPhase === 'ready' && state.writable !== true
                ? h('p', { className: 'mcpp-foot' }, t('readonlyNote'))
                : null,
              state.error === null ? null : h('p', { className: 'mcpp-detail', 'data-tone': 'error' }, state.error),
              state.configPhase === 'ready' && state.writable === true
                ? h('p', { className: 'mcpp-foot' }, t('nativeFoot'))
                : null
            )
          )
        )
      }

      function McpPanelIcon({ size }) {
        const edge = typeof size === 'number' ? size : 16
        return h('svg', {
          viewBox: '0 0 16 16',
          width: edge,
          height: edge,
          'aria-hidden': true,
          focusable: 'false',
          style: { display: 'block' },
        },
        h('rect', { x: 1.75, y: 1.75, width: 12.5, height: 4, rx: 1.25, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('rect', { x: 1.75, y: 10.25, width: 12.5, height: 4, rx: 1.25, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('circle', { cx: 4.5, cy: 3.75, r: 0.9, fill: 'currentColor' }),
        h('circle', { cx: 4.5, cy: 12.25, r: 0.9, fill: 'currentColor' }),
        h('path', { d: 'M8 6.4v3.2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
      }

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        label: () => t('panel'),
        locale: NS,
      }, McpPanelIcon))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, McpPanel))
    }

    return {
      inject: ['slots', 'locale', 'remote'],
      apply,
    }
  },
})
