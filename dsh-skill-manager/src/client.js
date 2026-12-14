/**
 * Browser half of the skill manager bundle.
 *
 * Registers the sidebar **Skills** panel and the page it opens. The page talks
 * to this bundle's Host service through a Remote contribution it mounts itself
 * (`skillManager`), because the shipped Remote assembly has no skill-file
 * namespace and the browser cannot write files on its own.
 */

window.__ModuleLoader__.load({
  id: 'dsh-skill-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace this panel owns. */
    const NS = 'skillPanel'
    /** Id shared by the sidebar entry and the main panel it opens. */
    const PANEL_ID = 'skills'
    /** Remote namespace the Host half exposes. */
    const REMOTE_NS = 'skillManager'
    /** Package name the contribution registers under. */
    const PACKAGE = 'dsh-skill-manager'
    /** Kebab-case skill name the registry accepts. */
    const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

    const zh = {
      panel: '技能',
      title: '技能',
      intro: '查看本会话可用的技能，并直接新建或修改技能文件',
      refresh: '刷新',
      searchPlaceholder: '搜索技能名、描述、适用场景或路径',
      whenPrefix: '适用：',
      loading: '正在读取技能…',
      empty: '这个目录下还没有技能文件。',
      noMatch: '没有匹配的技能。',
      noSession: '还没有可用的会话，拿不到工作目录。先新建一个会话再来。',
      workspace: '工作目录',
      folderPick: '目录',
      folderHint: '项目级技能根按工作目录算；一个目录可以有多个对话，这里按目录去重。',
      rootProjectDsh: '项目级 · .dsh/skills',
      rootProjectAgents: '项目级 · .agents/skills',
      rootUserDsh: '用户级 · ~/.dsh/skills',
      rootMissing: '目录还不存在',
      create: '新建技能',
      edit: '编辑',
      remove: '删除',
      confirmRemove: '确认删除',
      cancel: '取消',
      save: '保存',
      saving: '保存中…',
      copyName: '复制 /name',
      copyPath: '复制路径',
      copied: '已复制',
      copyFailed: '复制失败，请手动选中文本',
      editorNew: '新建技能',
      editorEdit: '编辑技能',
      nameLabel: '技能名（小写字母、数字和连字符）',
      pathLabel: '文件路径',
      bodyLabel: 'SKILL.md 内容',
      problems: '这份内容不会被技能系统接受：{list}',
      problemMissingFrontmatter: '缺少 YAML frontmatter',
      problemMissingName: '缺少 name',
      problemBadName: 'name 必须是 kebab-case',
      problemMissingDescription: '缺少 description',
      problemBadInvocation: '调用开关的取值不合法',
      saved: '已保存',
      removed: '已删除',
      folderWarn: '已保存。注意：目录名和 frontmatter 的 name 不一致，技能名以 frontmatter 为准。',
      conflict: '这个文件在外面被改过，请重新打开再保存。',
      writeFailed: '保存失败：{message}',
      readFailed: '读取失败：{message}',
      removeFailed: '删除失败：{message}',
      loadFailed: '读取技能目录失败：{message}',
      modelOff: '仅用户可调用',
      catalogOnly: '来自插件/预设',
      catalogNote: '标着「来自插件/预设」的技能由 bundle 或 agent preset 提供，只在会话目录里可见，这里只能复制、不能改——改它们请改对应插件。',
      invalid: '格式有问题',
      allRoots: '全部 · {count}',
      rootUserAgents: '用户级 · ~/.agents/skills',
      rootNotExist: '目录不存在',
      removing: '删除中…',
      noRoot: '先选一个技能根再新建',
      existsAlready: '同名技能已存在，换一个 name，或先编辑现有文件。',
      dirtyGuard: '编辑器里有未保存的改动：再点一次该行的「编辑」放弃并打开。',
      nameMissing: '缺少 name',
      problemSep: '、',
      problemBom: '文件开头有 BOM（技能系统要求首行正好是 ---）',
      problemLegacyKey: '用了驼峰写法（disableModelInvocation / userInvocable），技能系统会丢弃整个技能',
      template: '---\nname: {name}\ndescription: 一句话说明什么时候该用这个技能\n---\n\n# {name}\n\n在这里写完整的使用说明。\n',
      foot: '改动通过本机文件写入，技能系统会自动发现重新加载，无需重启。',
      diag: '诊断：命名空间 {ns} · 目录 {dir} · 文件 {files} 条 · 会话目录 {catalog} 条{filter}',
      diagSearch: ' · 搜索 “{q}”',
      diagOk: '已挂载',
      diagPending: '挂载中',
      diagFailed: '挂载失败',
    }

    const en = {
      panel: 'Skills',
      title: 'Skills',
      intro: 'Inspect the skills this Session can use, and create or edit skill files in place',
      refresh: 'Refresh',
      searchPlaceholder: 'Search name, description, when-to-use, or path',
      whenPrefix: 'Use when: ',
      loading: 'Reading skills…',
      empty: 'No skill file under this root yet.',
      noMatch: 'No skill matches this search.',
      noSession: 'No Session is available, so there is no working directory to resolve.',
      workspace: 'Working directory',
      folderPick: 'Folder',
      folderHint: 'Project roots follow the working directory; a folder can hold several conversations, so this list is de-duplicated per folder.',
      rootProjectDsh: 'Project · .dsh/skills',
      rootProjectAgents: 'Project · .agents/skills',
      rootUserDsh: 'User · ~/.dsh/skills',
      rootMissing: 'directory does not exist yet',
      create: 'New skill',
      edit: 'Edit',
      remove: 'Delete',
      confirmRemove: 'Confirm delete',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving…',
      copyName: 'Copy /name',
      copyPath: 'Copy path',
      copied: 'Copied',
      copyFailed: 'Copy failed; select the text instead',
      editorNew: 'New skill',
      editorEdit: 'Edit skill',
      nameLabel: 'Skill name (lowercase letters, digits, hyphens)',
      pathLabel: 'File path',
      bodyLabel: 'SKILL.md content',
      problems: 'The skill system would reject this content: {list}',
      problemMissingFrontmatter: 'no YAML frontmatter',
      problemMissingName: 'no name',
      problemBadName: 'name is not kebab-case',
      problemMissingDescription: 'no description',
      problemBadInvocation: 'an invocation flag has an invalid value',
      saved: 'Saved',
      removed: 'Deleted',
      folderWarn: 'Saved. Note: the folder name differs from the frontmatter name; the frontmatter wins.',
      conflict: 'This file changed outside the panel; reopen it before saving.',
      writeFailed: 'Could not save: {message}',
      readFailed: 'Could not read: {message}',
      removeFailed: 'Could not delete: {message}',
      loadFailed: 'Could not read the skill roots: {message}',
      modelOff: 'User only',
      catalogOnly: 'From a plugin or preset',
      catalogNote: 'Entries marked "From a plugin or preset" come from a bundle or agent preset and are only visible in the Session catalog; they are copied here but cannot be edited — change the plugin that provides them.',
      invalid: 'Invalid',
      allRoots: 'All · {count}',
      rootUserAgents: 'User · ~/.agents/skills',
      rootNotExist: 'directory does not exist',
      removing: 'Deleting…',
      noRoot: 'Choose a skill root before creating a skill',
      existsAlready: 'A skill with that name already exists; pick another name or edit the existing file.',
      dirtyGuard: 'The editor holds unsaved changes: click Edit on that row again to discard them and open it.',
      nameMissing: 'no name',
      problemSep: ', ',
      problemBom: 'the file starts with a BOM (the skill system requires the first line to be exactly ---)',
      problemLegacyKey: 'camelCase invocation keys (disableModelInvocation / userInvocable) make the skill system drop the skill',
      template: '---\nname: {name}\ndescription: One sentence on when to use this skill\n---\n\n# {name}\n\nWrite the full instructions here.\n',
      foot: 'Writes go straight to local files; the skill system picks them up without a restart.',
      diag: 'Diagnostics: namespace {ns} · folder {dir} · {files} files · {catalog} catalog entries{filter}',
      diagSearch: ' · search “{q}”',
      diagOk: 'mounted',
      diagPending: 'mounting',
      diagFailed: 'mount failed',
    }

    const CSS = `
.skp-page{display:flex;flex-direction:column;box-sizing:border-box;height:100%;overflow-y:auto;padding:0 clamp(24px,4vw,48px) 48px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
@media (max-width:767px){.skp-page{padding-inline:20px}}
.skp-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:16px;width:100%;max-width:960px;margin:0 auto;padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
.skp-headMain{min-width:0}
.skp-title{margin:0;font-size:20px;line-height:28px;font-weight:500}
.skp-intro{margin:4px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.skp-cwd{margin:4px 0 0;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.skp-session{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-top:8px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:16px}
.skp-select{max-width:min(100%,420px);height:26px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}
.skp-select:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skp-actions{display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px}
.skp-body{display:flex;flex-direction:column;gap:16px;width:100%;max-width:960px;margin:24px auto 0}
.skp-roots{display:flex;flex-wrap:wrap;gap:6px}
.skp-search{max-width:360px}
.skp-root{height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;cursor:pointer}
.skp-root[data-active='true']{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l3)}
@media (hover:hover){.skp-root:not([data-active='true']):hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.skp-root:active{background:var(--dsw-alias-interactive-bg-active)}
.skp-list{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.skp-row{padding:14px 2px;border-bottom:0.5px solid var(--dsw-alias-border-l2)}
.skp-row:last-child{border-bottom:0}
.skp-rowLine{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-width:0}
.skp-rowMain{display:flex;flex:1 1 240px;flex-direction:column;gap:2px;min-width:0}
.skp-name{display:flex;align-items:center;gap:8px;font-size:13.5px;line-height:20px;font-weight:500;overflow-wrap:anywhere}
.skp-badge{flex:none;height:18px;padding:0 6px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.skp-badge[data-tone='warn']{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);color:var(--dsw-alias-state-warn-primary)}
.skp-desc{font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.skp-meta{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.skp-button{height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:20px;cursor:pointer}
.skp-button:disabled{opacity:0.5;cursor:default}
@media (hover:hover){.skp-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.skp-button:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active)}
.skp-button:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skp-button[data-tone='danger']{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,transparent)}
.skp-editor{display:flex;flex-direction:column;gap:12px;padding:16px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1)}
.skp-editorHead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.skp-editorTitle{margin:0;font-size:14px;line-height:22px;font-weight:500}
.skp-field{display:flex;flex-direction:column;gap:6px}
.skp-label{font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.skp-input,.skp-area{width:100%;box-sizing:border-box;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;outline:none}
.skp-area{min-height:320px;resize:vertical;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12.5px;line-height:19px;white-space:pre}
.skp-input:focus,.skp-area:focus{border-color:var(--dsw-alias-state-business-primary);box-shadow:inset 0 0 0 0.5px var(--dsw-alias-state-business-primary)}
.skp-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.skp-problem{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.skp-notice{margin:0;padding:8px 12px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:18px}
.skp-notice[data-tone='error']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.skp-notice[data-tone='info']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);color:var(--dsw-alias-label-primary)}
@media (pointer:coarse){.skp-input,.skp-area{font-size:16px}}
.skp-empty{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary)}
.skp-foot{width:100%;max-width:960px;margin:16px auto 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
`

    /** Read a diagnostic out of anything thrown or rejected. */
    function messageOf(error) {
      if (error !== null && typeof error === 'object' && typeof error.message === 'string') return error.message
      return String(error)
    }

    /**
     * Build the Remote contribution this panel mounts: one direct method per
     * Host service method, with strict codecs as the Gateway requires.
     * @param zod - the browser module table's zod runtime.
     * @returns a mountable contribution.
     */
    function createContribution(zod) {
      const jsonAny = () => ({ mode: 'strict', typeSymbol: `${PACKAGE}#json`, create: () => zod.any(), jsonSchema: {} })
      const endpoint = (method) => ({
        id: `${PACKAGE}#${REMOTE_NS}/${method}`,
        namespace: REMOTE_NS,
        service: REMOTE_NS,
        method,
        implementation: method,
        invocation: { kind: 'direct' },
        parameters: [{
          name: 'request',
          wire: 'request',
          source: 'json',
          codec: jsonAny(),
          strictCodec: jsonAny(),
        }],
        cancellation: { parameter: 'signal' },
        result: jsonAny(),
      })
      return {
        package: PACKAGE,
        descriptors: ['roots', 'list', 'read', 'write', 'removeFile'].map(endpoint),
      }
    }

    /** Snapshot store the panel renders through. */
    function createStore() {
      let state = {
        phase: 'loading',
        cwd: '',
        projectRoot: '',
        roots: [],
        entries: [],
        catalog: [],
        sessionId: '',
        folders: [],
        mountPhase: 'pending',
        mountError: null,
        activeRoot: 'all',
        query: '',
        error: null,
        notice: null,
        confirming: null,
        removing: null,
        editor: null,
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
        setEditor(patch) {
          if (state.editor === null) return
          store.set({ editor: { ...state.editor, ...patch } })
        },
      }
      return store
    }

    /** Subscribe a component to a store. */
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

    /** Client-side mirror of the frontmatter the Host will validate. */
    function inspectText(text) {
      const problems = []
      if (text.startsWith('\uFEFF')) problems.push('problemBom')
      const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text)
      if (match === null) return { problems: [...problems, 'problemMissingFrontmatter'], name: '' }
      const fields = {}
      for (const line of match[1].split(/\r?\n/)) {
        const pair = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line)
        if (pair === null) continue
        let value = pair[2].trim()
        if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
        fields[pair[1]] = value
      }
      const name = typeof fields.name === 'string' ? fields.name.trim() : ''
      if (name === '') problems.push('problemMissingName')
      else if (!SKILL_NAME_PATTERN.test(name)) problems.push('problemBadName')
      if (typeof fields.description !== 'string' || fields.description.trim() === '') problems.push('problemMissingDescription')
      if (fields.disableModelInvocation !== undefined || fields.userInvocable !== undefined) problems.push('problemLegacyKey')
      for (const key of ['disable-model-invocation', 'user-invocable']) {
        const raw = fields[key]
        if (raw === undefined) continue
        const value = String(raw).trim().toLowerCase()
        if (!['true', 'yes', 'on', '1', 'false', 'no', 'off', '0'].includes(value)) problems.push('problemBadInvocation')
      }
      return { problems, name }
    }

    /** A new skill file's starting text. */
    function templateFor(name, t) {
      const safe = SKILL_NAME_PATTERN.test(name) ? name : 'my-skill'
      return t('template', { name: safe })
    }

    /** Compare working directories the way Windows does: case and trailing separators do not matter. */
    function normalizeCwd(cwd) {
      return String(cwd === undefined || cwd === null ? '' : cwd).replace(/[\\/]+$/, '').toLowerCase()
    }

    /** The last path segment, for a compact folder label. */
    function baseName(cwd) {
      const text = String(cwd === undefined || cwd === null ? '' : cwd).replace(/[\\/]+$/, '')
      const index = Math.max(text.lastIndexOf('\\'), text.lastIndexOf('/'))
      return index === -1 ? text : text.slice(index + 1)
    }

    /** Merge the editable file entries with the Session's read-only catalog. */
    function mergeRows(fileEntries, catalog) {
      const rows = []
      const seen = new Set()
      for (const entry of fileEntries) {
        seen.add(entry.name)
        rows.push({
          key: `file:${entry.path}`,
          name: entry.name,
          description: entry.description,
          whenToUse: entry.whenToUse,
          path: entry.path,
          modelInvocable: entry.modelInvocable,
          problems: entry.problems,
          editable: true,
          source: entry.rootId,
          entry,
        })
      }
      for (const item of catalog) {
        if (item === null || typeof item !== 'object' || typeof item.name !== 'string') continue
        if (seen.has(item.name)) continue
        seen.add(item.name)
        rows.push({
          key: `catalog:${item.name}`,
          name: item.name,
          description: typeof item.description === 'string' ? item.description : '',
          whenToUse: typeof item.whenToUse === 'string' ? item.whenToUse : '',
          path: typeof item.path === 'string' ? item.path : '',
          modelInvocable: item.modelInvocable !== false,
          problems: [],
          editable: false,
          source: 'catalog',
        })
      }
      rows.sort((left, right) => left.name.localeCompare(right.name))
      return rows
    }

    /** The root label key for one root id. */
    function rootLabelKey(id) {
      if (id === 'project-dsh') return 'rootProjectDsh'
      if (id === 'project-agents') return 'rootProjectAgents'
      if (id === 'user-agents') return 'rootUserAgents'
      return 'rootUserDsh'
    }

    /** Map a Host problem id (or a local dictionary key) onto its dictionary key. */
    function problemKey(key) {
      const map = {
        'missing-frontmatter': 'problemMissingFrontmatter',
        'missing-name': 'problemMissingName',
        'bad-name': 'problemBadName',
        'missing-description': 'problemMissingDescription',
        'bad-disable-model-invocation': 'problemBadInvocation',
        'bad-user-invocable': 'problemBadInvocation',
        'legacy-invocation-key': 'problemLegacyKey',
        bom: 'problemBom',
      }
      return map[key] ?? key
    }

    /**
     * The panel plugin body.
     * @param ctx - the browser plugin context.
     */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'skill-panel: dictionaries')
      const t = ctx.locale.bind(NS)
      const store = createStore()
      const zod = require('zod')

      // The panel mounts its own Remote namespace: the shipped assembly carries
      // no skill-file capability, and this bundle is the only provider of one.
      let mountPromise = null
      let mountDisposer = null
      let mountFailure = null
      const mount = () => {
        mountPromise = (async () => {
          try {
            mountDisposer = await ctx.remote.$mount(createContribution(zod))
            mountFailure = null
            store.set({ mountPhase: 'ok' })
            return mountDisposer
          } catch (error) {
            mountFailure = messageOf(error)
            store.set({ mountPhase: 'failed', mountError: mountFailure })
            throw error
          }
        })()
        return mountPromise
      }
      const mounted = mount()
      ctx.effect(() => () => {
        // Release the namespace when this plugin unloads.
        void mounted.then(() => { if (mountDisposer !== null) void mountDisposer() }, () => {})
      }, 'skill-panel: remote contribution')

      /** One Host call, unwrapped. Retries the mount once after a carrier reset. */
      const call = async (method, request) => {
        try {
          await mounted
        } catch {
          // A mount that failed while the carrier was down gets one more chance.
          await mount()
        }
        // `ctx.get` reads a service without the injection guard: this namespace
        // is mounted by this plugin itself, so it can never be declared in
        // `inject` — `ctx.remote.skillManager` would throw "without inject".
        let namespace = ctx.get === undefined ? undefined : ctx.get(`remote.${REMOTE_NS}`)
        if (namespace === undefined) {
          try { namespace = ctx.remote[REMOTE_NS] } catch { /* guarded sub-service access */ }
        }
        if (namespace === undefined) throw new Error(`remote namespace ${REMOTE_NS} is not mounted${mountFailure === null ? '' : `: ${mountFailure}`}`)
        if (typeof namespace[method] !== 'function') throw new Error(`remote method ${REMOTE_NS}/${method} is not mounted`)
        let response
        try {
          response = await namespace[method](request)
        } catch (error) {
          // Name the failing method: a screenshot of the notice is the whole
          // diagnostic on a machine this plugin cannot inspect.
          throw new Error(`${method}: ${messageOf(error)}`)
        }
        if (response !== null && typeof response === 'object' && response.ok === true) return response.value
        const failure = response !== null && typeof response === 'object' ? response.error : undefined
        throw new Error(failure === undefined ? 'the Host call failed' : String(failure.message))
      }

      /** Resolve the working directory the roots are computed from. */
      const resolveCwd = async (preferredCwd) => {
        try {
          const value = await ctx.remote.session.list({})
          if (value !== null && typeof value === 'object' && value.ok === true) {
            const items = Array.isArray(value.value?.items) ? value.value.items : []
            const usable = items.filter((item) => typeof item?.cwd === 'string' && item.cwd !== ''
              && item.blank !== true && item.origin !== 'subagent')
            usable.sort((left, right) => (Number(right.updatedAt) || 0) - (Number(left.updatedAt) || 0))
            if (usable.length > 0) {
              // Folders, not Sessions: several conversations may share one working
              // directory, and the project roots are a property of that directory.
              const folders = []
              const byKey = new Map()
              for (const item of usable) {
                const cwd = String(item.cwd)
                const key = normalizeCwd(cwd)
                const existing = byKey.get(key)
                if (existing !== undefined) {
                  existing.sessionCount += 1
                  continue
                }
                const row = { cwd, key, sessionId: String(item.sessionId ?? ''), sessionCount: 1 }
                byKey.set(key, row)
                folders.push(row)
              }
              // The sidebar panel has no Session scope of its own, so it defaults to
              // the most recently active folder and lets the user pick another one.
              const pinned = preferredCwd === undefined ? undefined : byKey.get(normalizeCwd(preferredCwd))
              const chosen = pinned === undefined ? folders[0] : pinned
              return { cwd: chosen.cwd, sessionId: chosen.sessionId, folders }
            }
          }
        } catch {
          // A Host without Session listing still manages the user-level root.
        }
        return { cwd: '', sessionId: '', folders: [] }
      }

      /** The Session's own skill catalog: bundle, preset, and filesystem skills merged by the Host. */
      const readCatalog = async (sessionId) => {
        // Optional namespace: the file list must survive a Host that does not serve it.
        const skills = ctx.get === undefined ? undefined : ctx.get('remote.skills')
        if (sessionId === '' || skills === undefined || typeof skills.list !== 'function') return []
        try {
          const response = await skills.list({ sessionId })
          if (response !== null && typeof response === 'object' && response.ok === true) {
            return Array.isArray(response.value?.skills) ? response.value.skills : []
          }
        } catch {
          // The catalog is a bonus view; the file list still stands without it.
        }
        return []
      }

      const load = async (options) => {
        const preferredCwd = options === undefined || options === null ? undefined : options.cwd
        store.set({ phase: store.getSnapshot().entries.length === 0 ? 'loading' : 'ready', error: null, confirming: null })
        try {
          const { cwd, sessionId, folders } = await resolveCwd(preferredCwd)
          if (cwd === '') {
            // Without a Session there is no working directory, so neither project
            // root can be resolved; the panel says so instead of guessing one.
            store.set({ phase: 'ready', cwd: '', sessionId: '', folders: [], projectRoot: '', roots: [], entries: [], catalog: [], notice: { tone: 'error', text: t('noSession') } })
            return
          }
          const [fileScan, catalogScan] = await Promise.allSettled([call('list', { cwd }), readCatalog(sessionId)])
          const catalog = catalogScan.status === 'fulfilled' ? catalogScan.value : []
          if (fileScan.status === 'rejected') {
            // The file half is the editable one; when it fails the read-only
            // Session catalog still renders, and the error says which call broke.
            store.set({
              phase: 'ready',
              cwd,
              sessionId,
              folders,
              projectRoot: cwd,
              roots: [],
              entries: [],
              catalog,
              error: t('loadFailed', { message: messageOf(fileScan.reason) }),
            })
            return
          }
          const value = fileScan.value
          store.set({
            phase: 'ready',
            cwd,
            sessionId,
            folders,
            projectRoot: String(value?.projectRoot ?? cwd),
            roots: Array.isArray(value?.roots) ? value.roots : [],
            entries: Array.isArray(value?.entries) ? value.entries : [],
            catalog,
            error: null,
          })
        } catch (error) {
          store.set({ phase: 'ready', error: t('loadFailed', { message: messageOf(error) }) })
        }
      }

      const openEditor = async (entry) => {
        const state = store.getSnapshot()
        // A dirty draft needs a second click before another row replaces it.
        if (state.editor !== null && state.editor.dirty === true && state.confirming !== entry.path) {
          store.set({ confirming: entry.path, notice: { tone: 'info', text: t('dirtyGuard') } })
          return
        }
        store.set({ notice: null, confirming: null })
        try {
          const value = await call('read', { cwd: state.cwd, path: entry.path })
          const text = String(value?.text ?? '')
          store.set({
            editor: {
              mode: 'edit',
              path: String(value?.path ?? entry.path),
              version: Number(value?.version) || undefined,
              rootId: entry.rootId,
              name: entry.name,
              text,
              base: text,
              dirty: false,
              busy: false,
              error: null,
              problems: inspectText(text).problems,
            },
          })
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('readFailed', { message: messageOf(error) }) } })
        }
      }

      const startCreate = () => {
        const state = store.getSnapshot()
        const roots = state.roots.filter((root) => root.scope === 'project' || root.scope === 'user')
        const rootId = state.activeRoot !== 'all'
          ? state.activeRoot
          : (roots.find((root) => root.id === 'project-dsh') ?? roots[0])?.id
        if (rootId === undefined) {
          store.set({ notice: { tone: 'error', text: t('noRoot') } })
          return
        }
        const name = 'my-skill'
        const text = templateFor(name, t)
        store.set({
          confirming: null,
          notice: null,
          editor: {
            mode: 'create',
            path: '',
            version: undefined,
            rootId,
            name,
            text,
            base: text,
            dirty: false,
            busy: false,
            error: null,
            problems: inspectText(text).problems,
          },
        })
      }

      const save = async () => {
        const editor = store.getSnapshot().editor
        if (editor === null) return
        const inspected = inspectText(editor.text)
        if (inspected.problems.length > 0) {
          store.setEditor({ problems: inspected.problems })
          return
        }
        const state = store.getSnapshot()
        const root = state.roots.find((candidate) => candidate.id === editor.rootId)
        if (editor.mode === 'create' && root === undefined) {
          store.setEditor({ error: t('noRoot') })
          return
        }
        const path = editor.mode === 'create'
          ? `${String(root.path).replace(/[\\/]+$/, '')}/${inspected.name}/SKILL.md`
          : editor.path
        store.setEditor({ busy: true, error: null })
        try {
          const value = await call('write', {
            cwd: state.cwd,
            path,
            text: editor.text,
            expectedVersion: editor.mode === 'edit' ? editor.version : undefined,
          })
          const warnings = Array.isArray(value?.warnings) ? value.warnings : []
          store.set({
            editor: null,
            notice: {
              tone: 'info',
              text: warnings.includes('folder-name-differs') ? t('folderWarn') : t('saved'),
            },
          })
          await load()
        } catch (error) {
          const message = messageOf(error)
          const conflict = /changed since it was opened|was removed since it was opened/i.test(message)
          const exists = /already exists at/i.test(message)
          store.setEditor({
            busy: false,
            error: conflict ? t('conflict') : exists ? t('existsAlready') : t('writeFailed', { message }),
          })
        }
      }

      const removeEntry = async (entry) => {
        const state = store.getSnapshot()
        if (state.confirming !== entry.path) {
          store.set({ confirming: entry.path, notice: null })
          return
        }
        store.set({ confirming: null, removing: entry.path })
        try {
          await call('removeFile', { cwd: state.cwd, path: entry.path })
          if (state.editor !== null && state.editor.path === entry.path) store.set({ editor: null })
          store.set({ notice: { tone: 'info', text: t('removed') } })
          await load()
        } catch (error) {
          store.set({ notice: { tone: 'error', text: t('removeFailed', { message: messageOf(error) }) } })
        } finally {
          store.set({ removing: null })
        }
      }

      const copy = async (text) => {
        try {
          await navigator.clipboard.writeText(text)
          store.set({ notice: { tone: 'info', text: t('copied') } })
        } catch {
          store.set({ notice: { tone: 'error', text: t('copyFailed') } })
        }
      }

      ctx.effect(() => {
        void load()
        return () => {}
      }, 'skill-panel: initial load')
      ctx.effect(() => ctx.on('connection/reset', () => { void load() }), 'skill-panel: reconnect')

      function Editor() {
        const state = useStore(store)
        const editor = state.editor
        const areaRef = React.useRef(null)
        React.useEffect(() => {
          if (editor !== null && areaRef.current !== null) areaRef.current.focus()
        }, [editor === null ? null : editor.mode + editor.path])
        if (editor === null) return null
        const root = state.roots.find((candidate) => candidate.id === editor.rootId)
        const derivedName = inspectText(editor.text).name
        const path = editor.mode === 'create' && root !== undefined
          ? `${String(root.path).replace(/[\\/]+$/, '')}/${derivedName || 'my-skill'}/SKILL.md`
          : editor.path
        return h('section', { className: 'skp-editor', 'aria-label': editor.mode === 'create' ? t('editorNew') : t('editorEdit') },
          h('div', { className: 'skp-editorHead' },
            h('h3', { className: 'skp-editorTitle' }, editor.mode === 'create' ? t('editorNew') : t('editorEdit')),
            h('div', { className: 'skp-actions' },
              h('button', {
                type: 'button',
                className: 'skp-button',
                disabled: editor.busy,
                onClick: () => { store.set({ editor: null }) },
              }, t('cancel')),
              h('button', {
                type: 'button',
                className: 'skp-button',
                'aria-busy': editor.busy ? 'true' : 'false',
                disabled: editor.busy || editor.problems.length > 0,
                onClick: () => { void save() },
              }, editor.busy ? t('saving') : t('save'))
            )
          ),
          h('p', { className: 'skp-meta' }, `${t('pathLabel')} · ${path}`),
          editor.problems.length > 0
            ? h('p', { className: 'skp-problem', role: 'status' }, t('problems', { list: editor.problems.map((key) => t(problemKey(key))).join(t('problemSep')) }))
            : null,
          editor.error === null ? null : h('p', { className: 'skp-problem', role: 'alert' }, editor.error),
          h('div', { className: 'skp-field' },
            h('span', { className: 'skp-label' }, `${t('bodyLabel')} · ${derivedName === '' ? t('nameMissing') : derivedName}`),
            h('textarea', {
              ref: areaRef,
              className: 'skp-area',
              spellCheck: false,
              'aria-label': t('bodyLabel'),
              value: editor.text,
              onKeyDown: (event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  store.set({ editor: null })
                  return
                }
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault()
                  if (!editor.busy && editor.problems.length === 0) void save()
                }
              },
              onChange: (event) => {
                const text = event.target.value
                store.setEditor({ text, dirty: text !== editor.base, problems: inspectText(text).problems })
              },
            })
          ),
          h('p', { className: 'skp-hint' }, t('nameLabel'))
        )
      }

      function SkillRow({ row }) {
        const state = useStore(store)
        const entry = row.entry
        const confirming = row.editable && state.confirming === entry.path
        const removing = row.editable && state.removing === entry.path
        const invalid = Array.isArray(row.problems) && row.problems.length > 0
        const nameUsable = !invalid || !row.problems.some((key) => key === 'missing-name' || key === 'bad-name')
        return h('li', { className: 'skp-row' },
          h('div', { className: 'skp-rowLine' },
            h('div', { className: 'skp-rowMain' },
              h('span', { className: 'skp-name' },
                row.name,
                row.editable ? null : h('span', { className: 'skp-badge' }, t('catalogOnly')),
                row.modelInvocable === false ? h('span', { className: 'skp-badge' }, t('modelOff')) : null,
                invalid ? h('span', { className: 'skp-badge', 'data-tone': 'warn' }, t('invalid')) : null
              ),
              row.description === '' ? null : h('span', { className: 'skp-desc' }, row.description),
              row.whenToUse === '' ? null : h('span', { className: 'skp-desc' }, `${t('whenPrefix')}${row.whenToUse}`),
              row.path === '' ? null : h('span', { className: 'skp-meta' }, row.path)
            ),
            h('div', { className: 'skp-actions' },
              h('button', {
                type: 'button',
                className: 'skp-button',
                'aria-label': `${t('copyName')} · ${row.name}`,
                disabled: !nameUsable,
                onClick: () => { void copy(`/${row.name}`) },
              }, t('copyName')),
              row.path === '' ? null : h('button', {
                type: 'button',
                className: 'skp-button',
                'aria-label': `${t('copyPath')} · ${row.name}`,
                onClick: () => { void copy(String(row.path)) },
              }, t('copyPath')),
              row.editable ? h('button', {
                type: 'button',
                className: 'skp-button',
                'aria-label': `${t('edit')} · ${row.name}`,
                onClick: () => { void openEditor(entry) },
              }, t('edit')) : null,
              row.editable ? h('button', {
                type: 'button',
                className: 'skp-button',
                'data-tone': 'danger',
                'aria-label': `${confirming ? t('confirmRemove') : t('remove')} · ${row.name}`,
                disabled: removing,
                onClick: () => { void removeEntry(entry) },
              }, removing ? t('removing') : confirming ? t('confirmRemove') : t('remove')) : null
            )
          )
        )
      }

      function SkillPanel() {
        const state = useStore(store)
        const roots = state.roots.filter((root) => root.scope === 'project' || root.scope === 'user')
        const query = state.query.trim().toLowerCase()
        // A root id left over from another folder would filter every row away silently.
        const activeRoot = state.activeRoot === 'all'
          || roots.some((root) => root.id === state.activeRoot)
          ? state.activeRoot
          : 'all'
        const allRows = mergeRows(state.entries, state.catalog)
        const visible = allRows
          .filter((row) => activeRoot === 'all' || row.source === activeRoot)
          .filter((row) => {
            if (query === '') return true
            const haystack = [row.name, row.description, row.whenToUse, row.path]
              .filter((value) => typeof value === 'string')
              .join(' ')
              .toLowerCase()
            return haystack.includes(query)
          })
        return h(React.Fragment, null,
          h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
          h('div', { className: 'skp-page' },
            h('header', { className: 'skp-head' },
              h('div', { className: 'skp-headMain' },
                h('h2', { className: 'skp-title' }, t('title')),
                h('p', { className: 'skp-intro' }, t('intro')),
                state.projectRoot === '' ? null : h('p', { className: 'skp-cwd' }, `${t('workspace')} · ${state.projectRoot}`),
                state.folders.length <= 1 ? null : h('label', { className: 'skp-session', title: t('folderHint') },
                  h('span', null, t('folderPick')),
                  h('select', {
                    className: 'skp-select',
                    value: normalizeCwd(state.cwd),
                    'aria-label': t('folderHint'),
                    onChange: (event) => { void load({ cwd: event.target.value }) },
                  }, state.folders.map((row) => h('option', {
                    key: row.key,
                    value: row.key,
                  }, row.cwd)))
                )
              ),
              h('div', { className: 'skp-actions' },
                h('button', {
                  type: 'button',
                  className: 'skp-button',
                  disabled: state.phase === 'loading',
                  onClick: () => { void load({ cwd: store.getSnapshot().cwd }) },
                }, t('refresh')),
                h('button', {
                  type: 'button',
                  className: 'skp-button',
                  disabled: state.phase !== 'ready' || roots.length === 0,
                  onClick: startCreate,
                }, t('create'))
              )
            ),
            h('div', { className: 'skp-body' },
              state.notice === null ? null : h('p', {
                className: 'skp-notice',
                'data-tone': state.notice.tone,
                role: state.notice.tone === 'error' ? 'alert' : 'status',
              }, state.notice.text),
              state.error === null ? null : h('p', { className: 'skp-problem', role: 'alert' }, state.error),
              h('input', {
                type: 'search',
                className: 'skp-input skp-search',
                value: state.query,
                placeholder: t('searchPlaceholder'),
                'aria-label': t('searchPlaceholder'),
                onChange: (event) => { store.set({ query: event.target.value }) },
              }),
              h('div', { className: 'skp-roots' },
                h('button', {
                  type: 'button',
                  className: 'skp-root',
                  'data-active': activeRoot === 'all' ? 'true' : 'false',
                  'aria-pressed': activeRoot === 'all' ? 'true' : 'false',
                  onClick: () => { store.set({ activeRoot: 'all' }) },
                }, t('allRoots', { count: allRows.length })),
                roots.map((root) => h('button', {
                  key: root.id,
                  type: 'button',
                  className: 'skp-root',
                  'data-active': activeRoot === root.id ? 'true' : 'false',
                  'aria-pressed': activeRoot === root.id ? 'true' : 'false',
                  title: String(root.path),
                  onClick: () => { store.set({ activeRoot: root.id }) },
                }, root.exists === true
                  ? t(rootLabelKey(root.id))
                  : `${t(rootLabelKey(root.id))} · ${t('rootNotExist')}`))
              ),
              h(Editor, null),
              state.cwd === ''
                ? null
                : state.phase === 'loading'
                  ? h('p', { className: 'skp-empty' }, t('loading'))
                  : allRows.length === 0
                    ? h('p', { className: 'skp-empty' }, t('empty'))
                    : visible.length === 0
                      ? h('p', { className: 'skp-empty' }, query === '' ? t('empty') : t('noMatch'))
                      : h('ul', { className: 'skp-list' },
                        visible.map((row) => h(SkillRow, { key: row.key, row }))
                      ),
              state.catalog.length === 0 ? null : h('p', { className: 'skp-foot' }, t('catalogNote')),
              h('p', { className: 'skp-foot' }, t('foot')),
              h('p', { className: 'skp-foot' }, t('diag', {
                ns: state.mountPhase === 'ok' ? t('diagOk') : state.mountPhase === 'failed' ? t('diagFailed') : t('diagPending'),
                dir: state.cwd === '' ? '—' : baseName(state.cwd),
                files: state.entries.length,
                catalog: state.catalog.length,
                filter: state.query.trim() === '' ? '' : t('diagSearch', { q: state.query.trim() }),
              }))
            )
          )
        )
      }

      function SkillPanelIcon({ size }) {
        const edge = typeof size === 'number' ? size : 16
        return h('svg', {
          viewBox: '0 0 16 16',
          width: edge,
          height: edge,
          'aria-hidden': true,
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', { d: 'M3.25 2.25h6l3.5 3.5v7.5a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75V3a.75.75 0 0 1 .75-.75Z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M9.25 2.4V5.9h3.4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M5.4 9.4h5.2M5.4 11.4h3.4', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
      }

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 21,
        label: () => t('panel'),
        locale: NS,
      }, SkillPanelIcon))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, SkillPanel))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.session'],
      apply,
    }
  },
})
