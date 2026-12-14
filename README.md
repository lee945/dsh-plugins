# dsh-plugins

Sidebar panels for the [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) desktop/web client. One folder per plugin; every folder is a complete, independently installable bundle.

> Unofficial community plugins. Not affiliated with, endorsed by, or supported by DeepSeek.

| Folder | Bundle | Panel |
| --- | --- | --- |
| [`dsh-mcp-panel/`](dsh-mcp-panel) | `dsh-mcp-panel` | **MCP** — live server status plus test, restart, enable/disable, create, edit, delete |
| [`dsh-skill-manager/`](dsh-skill-manager) | `dsh-skill-manager` | **Skills** — every skill the current folder can use, with search, copy, preview, and create/edit/delete |

## Layout

```
dsh-plugins/
├── README.md                        这一份：总体说明 + 每个文件干什么
├── LICENSE                          MIT
├── .gitignore                       忽略 node_modules / dist / *.tgz / 编辑器文件
├── .gitattributes                   统一 LF 行尾（Windows 上不再刷 CRLF 警告）
├── dist/                            打包产物（已忽略，发 Release 用）
│
├── dsh-mcp-panel/                   ── MCP 服务器面板 ──
│   ├── package.json                 包名、版本、exports 入口、dsh.bundle / dsh.client 声明
│   ├── cordis.patch.yml             bundle 补丁：往 profile 里插一行 mcp-panel，并把
│   │                                mcp-manager.config.servers 的四个服务器默认设为停用
│   ├── icon.svg                     侧边栏图标（两个矩形 + 两个点）
│   ├── src/
│   │   ├── index.js                 Host 半：空 apply（面板是纯浏览器表面，不需要 Host 逻辑）
│   │   └── client.js                浏览器半：侧边栏入口 + 页面 + 服务器表单 + 全部样式
│   ├── test/
│   │   └── helpers.smoke.mjs        20 个纯函数用例（名字正则、参数解析、草稿校验、条目构造）
│   ├── locale/
│   │   ├── zh.json                  面板外部文案（侧边栏标题）
│   │   └── en.json
│   └── docs/
│       └── DETAIL.md                设计说明：每列数据来源、写通道、测试超时为什么是 10 秒
│
└── dsh-skill-manager/              ── 技能面板 ──
    ├── package.json                 同上；依赖 @deepseek-ai/cordis 与 dsh-typert-protocol
    ├── cordis.patch.yml             bundle 补丁：插入 skill-manager 行
    ├── icon.svg                     侧边栏图标（一页带勾的文档）
    ├── src/
    │   ├── host3.js                 Host 半：手写 typert Remote，四个技能根的 list/read/write/removeFile，
    │   │                            路径围栏、frontmatter 解析、mtime 冲突检测
    │   └── client.js                浏览器半：侧边栏入口 + 页面 + 搜索 + 根切换 + 编辑器
    ├── locale/
    │   ├── zh.json                  面板外部文案
    │   └── en.json
    └── docs/
        ├── DETAIL.md                实现细节：Remote 契约、四个根、路径与并发防护
        └── USAGE.md                 使用与排错：界面说明、常见操作、失败文案对照表
```

`src/` 放运行时代码，`test/` 只放测试（不进 tarball），`locale/` 是面板自己的字典（`ctx.locale.register`），`docs/` 是给人看的。两个包的 `files` 字段都写死了发布清单，所以 `test/` 不会被 `npm pack` 打进去。

## Install

Requires DSH Desktop or `dsh web` with the `desktop` profile.

1. Download the bundle from [Releases](../../releases), or build it yourself (see below).

   | Bundle | Version | Asset | SHA-256 |
   | --- | --- | --- | --- |
   | `dsh-mcp-panel` | 1.1.4 | [`dsh-mcp-panel-1.1.4.tgz`](../../releases/download/mcp-panel-v1.1.4/dsh-mcp-panel-1.1.4.tgz) | `6d612d86…d25d9da4` |
   | `dsh-skill-manager` | 1.5.1 | [`dsh-skill-manager-1.5.1.tgz`](../../releases/download/skill-manager-v1.5.1/dsh-skill-manager-1.5.1.tgz) | `0b75ad20…7c01be9b` |

2. Install with the built-in plugin manager:

```
plugin_manager install_bundle <path-to-tarball>
```

3. Refresh the window (`Ctrl+R`). A **MCP** and/or **Skills** entry appears in the left sidebar.

Do **not** install these with `link:`. A linked workspace has no `node_modules`, so the Host half cannot resolve `@deepseek-ai/*` and the bundle dies with `ERR_MODULE_NOT_FOUND`. The tarballs declare their dependencies and work.

To uninstall, use `plugin_manager remove_bundle <name>`. On a `link:` install that **wipes the linked directory** — one more reason to use the tarballs.

## Build

```bash
# 纯函数测试（直接读真实源码跑，不复制一份）
node dsh-mcp-panel/test/helpers.smoke.mjs

# 语法检查
node --check dsh-mcp-panel/src/client.js
node --check dsh-skill-manager/src/client.js
node --check dsh-skill-manager/src/host3.js

# 出包（装到 dist/，README 里的 Release 附件就是这两个）
cd dsh-mcp-panel && npm pack --pack-destination ../dist
cd ../dsh-skill-manager && npm pack --pack-destination ../dist
```

## How the panels write

Neither panel ships write logic of its own:

- **MCP** goes through the settings `ConfigForms` service (`mutate` with `set` / `unset` path ops) against `mcp-manager.config.servers`, so writes get the same revision checking as every other setting.
- **Skills** writes plain files under `<workspace>/.dsh/skills`, `<workspace>/.agents/skills`, `~/.dsh/skills`, `~/.agents/skills` through a typert Remote that confines every path to one of those roots. The skill system picks the files up without a restart.

## Pitfalls worth knowing

1. **The Host half is cached by resolved URL.** Toggling the plugin row or reinstalling does not re-import it. To verify new Host code, restart the app or rename the entry file so the Loader resolves a different URL. The browser half only needs a window refresh.
2. **`ctx.remote.<namespace>` throws without `inject`.** A plugin that mounts its own Remote namespace cannot list it in `inject`; read it with `ctx.get('remote.<namespace>')` instead.
3. **Host results must be lossless JSON.** A payload with an `undefined` field fails serialization; omit the key.
4. **Package names are local bundle ids.** Both packages are `private: true` and are not published to npm; the two names are already taken there by unrelated projects.
5. **Each bundle ships its own patch.** `package.json` → `dsh.bundle.patch` points at the package's `cordis.patch.yml`, so the profile root's `cordis.patch.yml` needs no `insert` row for these plugins. The `mcp-manager` block inside the MCP panel's patch is a bundle-layer default; once a profile layer writes `servers`, that profile copy wins and the shipped defaults stop applying. If you ever publish, rename to `@<your-scope>/...` first.

## License

MIT — see [LICENSE](LICENSE).
