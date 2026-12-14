# dsh-plugins

[English](README.md) · **简体中文**

给 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）桌面端 / Web 客户端做的侧边栏面板。一个插件一个文件夹，每个文件夹都是完整、可单独安装的 bundle。

> 非官方社区插件，与 DeepSeek 无隶属关系，也未获其背书或支持。

| 文件夹 | 包名 | 面板 |
| --- | --- | --- |
| [`dsh-mcp-panel/`](dsh-mcp-panel) | `dsh-mcp-panel` | **MCP** —— 服务器实时状态，以及测试、重启、启停、新建、编辑、删除 |
| [`dsh-skill-manager/`](dsh-skill-manager) | `dsh-skill-manager` | **技能** —— 当前工作目录能用的全部技能，支持搜索、复制、预览、新建/编辑/删除 |

## 目录结构

```
dsh-plugins/
├── README.md                        英文说明；本文件是 README.zh-CN.md
├── LICENSE                          MIT
├── .gitignore                       忽略 node_modules / dist / *.tgz / 编辑器文件
├── .gitattributes                   统一 LF 行尾（Windows 上不再刷 CRLF 警告）
├── dist/                            打包产物（已忽略，只给 Release 用）
│
├── dsh-mcp-panel/                   ── MCP 服务器面板 ──
│   ├── package.json                 包名、版本、exports 入口、dsh.bundle / dsh.client 声明
│   ├── cordis.patch.yml             bundle 补丁：插入 mcp-panel 行，并带一份
│   │                                mcp-manager.config.servers 默认值（四个服务器全停用）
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
└── dsh-skill-manager/               ── 技能面板 ──
    ├── package.json                 同上；依赖 @deepseek-ai/cordis 与 dsh-typert-protocol
    ├── cordis.patch.yml             bundle 补丁：插入 skill-manager 行
    ├── icon.svg                     侧边栏图标（一页带勾的文档）
    ├── src/
    │   ├── host3.js                 Host 半：手写 typert Remote，四个技能根的
    │   │                            list / read / write / removeFile，路径围栏、
    │   │                            frontmatter 解析、mtime 冲突检测
    │   └── client.js                浏览器半：侧边栏入口 + 页面 + 搜索 + 根切换 + 编辑器
    ├── locale/
    │   ├── zh.json                  面板外部文案
    │   └── en.json
    └── docs/
        ├── DETAIL.md                实现细节：Remote 契约、四个根、路径与并发防护
        └── USAGE.md                 使用与排错：界面说明、常见操作、失败文案对照表
```

`src/` 放运行时代码，`test/` 只放测试（不会被打进 tarball），`locale/` 是面板自己的字典（`ctx.locale.register`），`docs/` 是给人看的。两个包的 `files` 字段都写死了发布清单，所以 `test/` 不会被 `npm pack` 带进去。

## 安装

需要 DSH 桌面端，或带 `desktop` profile 的 `dsh web`。

1. 从 [Releases](../../releases) 下载 tgz，或自己出包（见下）。

   | 包名 | 版本 | 附件 | SHA-256 |
   | --- | --- | --- | --- |
   | `dsh-mcp-panel` | 1.1.4 | [`dsh-mcp-panel-1.1.4.tgz`](../../releases/download/mcp-panel-v1.1.4/dsh-mcp-panel-1.1.4.tgz) | `6d612d86…d25d9da4` |
   | `dsh-skill-manager` | 1.5.1 | [`dsh-skill-manager-1.5.1.tgz`](../../releases/download/skill-manager-v1.5.1/dsh-skill-manager-1.5.1.tgz) | `0b75ad20…7c01be9b` |

2. 用内置插件管理器安装：

   ```
   plugin_manager install_bundle <tgz 的路径>
   ```

3. 刷新窗口（`Ctrl+R`），左侧边栏会出现 **MCP** 和/或 **技能** 入口。

**不要用 `link:` 安装。** 链接进来的工作区没有 `node_modules`，Host 半 import `@deepseek-ai/*` 会直接 `ERR_MODULE_NOT_FOUND`；tarball 自己声明了依赖，装上去就能跑。

卸载用 `plugin_manager remove_bundle <包名>`。注意对 `link:` 安装执行卸载会**清空它指向的目录** —— 又一条该用 tarball 的理由。

## 出包

```bash
# 纯函数测试（直接读真实源码跑，不复制一份）
node dsh-mcp-panel/test/helpers.smoke.mjs

# 语法检查
node --check dsh-mcp-panel/src/client.js
node --check dsh-skill-manager/src/client.js
node --check dsh-skill-manager/src/host3.js

# 出包到 dist/（Release 挂的就是这两个）
cd dsh-mcp-panel && npm pack --pack-destination ../dist
cd ../dsh-skill-manager && npm pack --pack-destination ../dist
```

## 面板是怎么写的

两个面板都没有自带写逻辑：

- **MCP** 走设置里的 `ConfigForms` 服务（`mutate` + `set` / `unset` 路径操作）改 `mcp-manager.config.servers`，所以写入享受和其他设置一样的 revision 校验。
- **技能** 通过一个 typert Remote 直接写文件，落在 `<工作目录>/.dsh/skills`、`<工作目录>/.agents/skills`、`~/.dsh/skills`、`~/.agents/skills` 下，每条路径都被围栏限制在这四个根里。技能系统不用重启就能读到。

## 值得知道的坑

1. **Host 半按解析后的 URL 缓存模块。** 开关插件行或者重装都不会重新 import。要验证新的 Host 代码，要么重启应用，要么改 Host 入口文件名，让 Loader 解析出不同的 URL。浏览器半只需要刷新窗口。
2. **`ctx.remote.<ns>` 会抛 `cannot get property "remote.X" without inject`。** 插件自己挂的 Remote 命名空间不能写进 `inject`，要用 `ctx.get('remote.<ns>')` 取。
3. **Host 返回值必须是无损 JSON。** 带 `undefined` 字段的对象序列化会失败，用省略键代替。
4. **包名只是本地 bundle id。** 两个包都是 `private: true`，没有发布到 npm（这两个名字在 npm 上已被别人占用），真要发布请先改成 `@<你的scope>/...`。
5. **每个 bundle 自带补丁。** `package.json` 的 `dsh.bundle.patch` 指向包内的 `cordis.patch.yml`，所以 profile 根的 `cordis.patch.yml` 不需要为这两个插件写 `insert` 行。MCP 面板补丁里那块 `mcp-manager` 是 bundle 层默认值；一旦 profile 层写过 `servers`，就由 profile 那份说了算，包内默认不再生效。
6. **部分 Remote 方法名是保留的。** `has`、`empty`、`remove`、`installDirect`、`installScoped`、`assertMethodAvailable` 已被命名空间服务占用 —— 这就是技能面板的删除方法叫 `removeFile` 而不是 `remove` 的原因。

## 许可

MIT —— 见 [LICENSE](LICENSE)。
