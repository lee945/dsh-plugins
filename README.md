# dsh-panels

Two sidebar panels for the [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) desktop/web client:

| Package | Panel | What it does |
| --- | --- | --- |
| [`dsh-mcp-panel`](packages/dsh-mcp-panel) | **MCP** | Lists every MCP server DSH knows, shows live connection status, and lets you test, restart, **enable/disable, create, edit, and delete** them without touching YAML. |
| [`dsh-skill-manager`](packages/dsh-skill-manager) | **Skills** | Lists every skill the current folder can use (name, description, when-to-use, model-invocable flag, path), with search, copy `/name`, full-text preview, and **create/edit/delete** for the four skill roots. |

> Unofficial community plugins. Not affiliated with, endorsed by, or supported by DeepSeek.

## Why

DSH ships both subsystems, but you can only reach them by editing the profile patch by hand — or not at all, for MCP servers. These panels give you the same operations as clickable UI, and add the diagnostics you need when a server will not connect (which stage failed, why a probe times out, that a 500 came from the server itself, and so on).

## Install

Requires DSH Desktop or `dsh web` with the `desktop` profile.

1. Download the bundle you want from [Releases](../../releases) — `dsh-mcp-panel-<version>.tgz`, `dsh-skill-manager-<version>.tgz`.
2. Install it with the built-in plugin manager:

```
plugin_manager install_bundle <path-to-tarball>
```

3. Refresh the window (`Ctrl+R`). A **MCP** and/or **Skills** entry appears in the left sidebar.

Do **not** install these with `link:`. A linked workspace has no `node_modules`, so the Host half cannot resolve `@deepseek-ai/*` and the bundle fails with `ERR_MODULE_NOT_FOUND`. The tarballs declare their dependencies and work.

To uninstall, use `plugin_manager remove_bundle <name>`. On a `link:` install that **wipes the linked directory**, which is one more reason to use the tarballs.

## Layout

```
packages/
  dsh-mcp-panel/        MCP server panel
    index.js            Host half (registers nothing; the panel is a browser surface)
    client.js           Browser half: sidebar entry + page
    cordis.patch.yml    Bundle patch: inserts the plugin row
    locale/{zh,en}.json Panel-local strings
    docs/DETAIL.md      Design notes and failure-mode reference
  dsh-skill-manager/    Skills panel
    host3.js            Host half: a hand-written typert Remote over the filesystem
    client.js           Browser half: sidebar entry + page + editor
    cordis.patch.yml
    locale/{zh,en}.json
    docs/{DETAIL,USAGE}.md
```

Both are `private: true` and are **not published to npm** — the package name is just the local bundle id, and the two names are already taken on the registry by unrelated projects. If you ever want to publish, rename to `@<your-scope>/...` first.

## How the panels write

Neither panel ships write logic of its own:

- **MCP** goes through the settings `ConfigForms` service (`mutate` with `set`/`unset` path ops) against `mcp-manager.config.servers`, so writes get the same revision checking as every other setting.
- **Skills** writes plain files under `<workspace>/.dsh/skills`, `<workspace>/.agents/skills`, `~/.dsh/skills`, `~/.agents/skills` through a typert Remote that confines every path to one of those roots. The skill system picks the files up without a restart.

## Development

```bash
# helper tests for the MCP panel's form logic (real source, no copy)
node packages/dsh-mcp-panel/.smoke.mjs

# syntax check
node --check packages/dsh-mcp-panel/client.js
node --check packages/dsh-skill-manager/client.js
node --check packages/dsh-skill-manager/host3.js

# build a release tarball
cd packages/dsh-mcp-panel && npm pack
cd ../dsh-skill-manager && npm pack
```

### Pitfalls worth knowing

1. **The Host half is cached by resolved URL.** Toggling the plugin row or reinstalling does not re-import it. To verify new Host code, restart the app or rename the entry file (`index.js` → `host3.js`) so the Loader resolves a different URL. The browser half only needs a window refresh.
2. **`ctx.remote.<namespace>` throws without `inject`.** A plugin that mounts its own Remote namespace cannot list it in `inject`; read it with `ctx.get('remote.<namespace>')` instead.
3. **Host results must be lossless JSON.** A payload with an `undefined` field fails serialization; omit the key.

## License

MIT — see [LICENSE](LICENSE).
