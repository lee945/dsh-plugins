# dsh-plugins

**English** · [简体中文](README.zh-CN.md)

Sidebar panels for the [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) desktop/web client. One folder per plugin; every folder is a complete, independently installable bundle.

> Unofficial community plugins. Not affiliated with, endorsed by, or supported by DeepSeek.

| Folder | Bundle | Panel |
| --- | --- | --- |
| [`dsh-mcp-panel/`](dsh-mcp-panel) | `dsh-mcp-panel` | **MCP** — live server status plus test, restart, enable/disable, create, edit, delete |
| [`dsh-skill-manager/`](dsh-skill-manager) | `dsh-skill-manager` | **Skills** — every skill the current folder can use, with search, copy, preview, and create/edit/delete |

## Layout

```
dsh-plugins/
├── README.md                        this file (English); README.zh-CN.md is the Chinese one
├── LICENSE                          MIT
├── .gitignore                       ignores node_modules / dist / *.tgz / editor files
├── .gitattributes                   LF everywhere (no more CRLF warnings on Windows)
├── dist/                            packed tarballs (ignored; used for Releases only)
│
├── dsh-mcp-panel/                   ── MCP server panel ──
│   ├── package.json                 name, version, exports, dsh.bundle / dsh.client declarations
│   ├── cordis.patch.yml             bundle patch: inserts the mcp-panel row and ships the
│   │                                mcp-manager.config.servers defaults (all four disabled)
│   ├── icon.svg                     sidebar icon (two rectangles, two dots)
│   ├── src/
│   │   ├── index.js                 host half: empty apply (the panel is pure browser surface)
│   │   └── client.js                browser half: sidebar entry + page + server form + all styles
│   ├── test/
│   │   └── helpers.smoke.mjs        20 pure-function cases (name regex, arg parsing, draft
│   │                                validation, entry shapes)
│   ├── locale/
│   │   ├── zh.json                  panel strings (sidebar title)
│   │   └── en.json
│   └── docs/
│       └── DETAIL.md                design notes: where each column comes from, the write path,
│                                    why a test times out at 10 s
│
└── dsh-skill-manager/               ── skills panel ──
    ├── package.json                 same shape; depends on @deepseek-ai/cordis and dsh-typert-protocol
    ├── cordis.patch.yml             bundle patch: inserts the skill-manager row
    ├── icon.svg                     sidebar icon (a page with a check mark)
    ├── src/
    │   ├── host3.js                 host half: hand-written typert Remote over the four skill roots
    │   │                            (list / read / write / removeFile), path fencing,
    │   │                            frontmatter parsing, mtime conflict detection
    │   └── client.js                browser half: sidebar entry + page + search + root switch + editor
    ├── locale/
    │   ├── zh.json                  panel strings
    │   └── en.json
    └── docs/
        ├── DETAIL.md                internals: Remote contract, the four roots, path and concurrency guards
        └── USAGE.md                 usage and troubleshooting: UI walkthrough, common actions,
                                     failure-message table
```

`src/` holds runtime code, `test/` holds tests only (never packed), `locale/` is the panel's own dictionary (`ctx.locale.register`), and `docs/` is for humans. Both packages pin their publish list in `files`, so `test/` never ends up in the tarball.

## Install

Requires DSH Desktop, or `dsh web` with the `desktop` profile.

1. Download the bundle from [Releases](../../releases), or build it yourself (see below).

   | Bundle | Version | Asset | SHA-256 |
   | --- | --- | --- | --- |
   | `dsh-mcp-panel` | 1.1.4 | [`dsh-mcp-panel-1.1.4.tgz`](../../releases/download/mcp-panel-v1.1.4/dsh-mcp-panel-1.1.4.tgz) | `6d612d86…d25d9da4` |
   | `dsh-skill-manager` | 1.5.1 | [`dsh-skill-manager-1.5.1.tgz`](../../releases/download/skill-manager-v1.5.1/dsh-skill-manager-1.5.1.tgz) | `0b75ad20…7c01be9b` |

2. Install with the built-in plugin manager:

   ```
   plugin_manager install_bundle <path-to-tarball>
   ```

3. Refresh the window (`Ctrl+R`). An **MCP** and/or **Skills** entry appears in the left sidebar.

Do **not** install these with `link:`. A linked workspace has no `node_modules`, so the host half cannot resolve `@deepseek-ai/*` and the bundle dies with `ERR_MODULE_NOT_FOUND`. The tarballs declare their dependencies and work.

To uninstall, use `plugin_manager remove_bundle <name>`. On a `link:` install that **wipes the linked directory** — one more reason to use the tarballs.

## Build

```bash
# pure-function tests (run against the real sources, not a copy)
node dsh-mcp-panel/test/helpers.smoke.mjs

# syntax check
node --check dsh-mcp-panel/src/client.js
node --check dsh-skill-manager/src/client.js
node --check dsh-skill-manager/src/host3.js

# pack into dist/ (these two tarballs are the Release assets)
cd dsh-mcp-panel && npm pack --pack-destination ../dist
cd ../dsh-skill-manager && npm pack --pack-destination ../dist
```

## How the panels write

Neither panel ships write logic of its own:

- **MCP** goes through the settings `ConfigForms` service (`mutate` with `set` / `unset` path ops) against `mcp-manager.config.servers`, so writes get the same revision checking as every other setting.
- **Skills** writes plain files under `<workspace>/.dsh/skills`, `<workspace>/.agents/skills`, `~/.dsh/skills`, and `~/.agents/skills` through a typert Remote that confines every path to one of those roots. The skill system picks the files up without a restart.

## Pitfalls worth knowing

1. **The host half is cached by resolved URL.** Toggling the plugin row or reinstalling does not re-import it. To verify new host code, restart the app or rename the entry file so the loader resolves a different URL. The browser half only needs a window refresh.
2. **`ctx.remote.<namespace>` throws without `inject`.** A plugin that mounts its own Remote namespace cannot list it in `inject`; read it with `ctx.get('remote.<namespace>')` instead.
3. **Host results must be lossless JSON.** A payload with an `undefined` field fails serialization; omit the key.
4. **Package names are local bundle ids.** Both packages are `private: true` and are not published to npm; the two names are already taken there by unrelated projects, so rename to `@<your-scope>/...` before you ever publish.
5. **Each bundle ships its own patch.** `package.json` → `dsh.bundle.patch` points at the package's `cordis.patch.yml`, so the profile root's `cordis.patch.yml` needs no `insert` row for these plugins. The `mcp-manager` block inside the MCP panel's patch is a bundle-layer default; once a profile layer writes `servers`, that profile copy wins and the shipped defaults stop applying.
6. **Some Remote method names are reserved.** `has`, `empty`, `remove`, `installDirect`, `installScoped`, and `assertMethodAvailable` are taken by the namespace service, which is why the skills panel's delete method is called `removeFile` rather than `remove`.

## License

MIT — see [LICENSE](LICENSE).
