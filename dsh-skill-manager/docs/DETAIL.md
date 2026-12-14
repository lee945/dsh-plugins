# Skills 面板

左侧边栏新增 **技能** 入口。它管的是**磁盘上的技能文件**，和「模型目录里有哪些技能」是同一批东西的两面。

## 它做什么

| 区域 | 行为 |
| --- | --- |
| 根切换 | `项目级 · .dsh/skills`、`项目级 · .agents/skills`、`用户级 · ~/.dsh/skills`；目录不存在会提示 |
| 列表 | 两部分合并：① 三个（实为四个）本地根里的技能文件——可编辑；② 本会话技能目录里由 bundle / agent preset 提供的技能——只读，标「来自插件/预设」。每行：名字、description、`适用：…`（有 whenToUse 时）、绝对路径、徽标（`仅用户可调用` / `格式有问题`） |
| 搜索 | 匹配名字、描述、适用场景、路径 |
| 复制 /name、复制路径 | 一键复制，直接粘到对话框里使用 |
| 编辑 | 打开原文编辑 `SKILL.md`（等宽字体、实时校验 frontmatter） |
| 新建 | 选根 → 填内容 → 保存，自动建 `<root>/<name>/SKILL.md` |
| 删除 | 两段式：先点「删除」变成「确认删除」，再点一次才真的删 |

写入后由技能系统自己的目录监听发现变化，**不需要重启**。

## 为什么面板能写文件

浏览器在自己的权限里没有任何写文件能力（`workspaceFiles` 明确 "exposes no mutation operation"），所以这个 bundle 自带一个 Host 侧服务：它注册一个 `skillManager` Remote 命名空间（`roots` / `list` / `read` / `write` / `removeFile`），面板通过它读写技能文件。

## 安全边界

- **路径只能落在技能根里**：`<workspace>/.dsh/skills`、`<workspace>/.agents/skills`、`<dshHome>/skills` 之外的目标一律拒绝，且必须是 `.md`。
- **写入前校验 frontmatter**：`name` 必填且为 kebab-case、`description` 必填、`disable-model-invocation` / `user-invocable` 只能是合法的布尔写法；不合法直接拒绝写盘，不会留下半成品。
- **版本栅栏**：编辑时带上文件 mtime，若在面板之外被改过，保存会被拒并提示重新打开，避免覆盖别人的修改。
- **单文件上限** 512 KB。

## 已知限制

- 只**能改**本地文件根里的技能。由 bundle / preset 内嵌提供的技能（例如 office、dsh-doc）会以只读行出现，标「来自插件/预设」——它们随插件升级，改它们请改对应插件。
- 会话目录只取「用户可调用」的技能（Host 的 `skills/list` 就是这么过滤的），纯模型侧技能不会出现在只读行里。
- 目录扫描是**一层深**：只认 `<root>/<name>/SKILL.md` 和 `<root>/<name>.md`，和文件系统 provider 的规则一致；更深层的不会被发现。
- 想控制某个技能「只给用户 / 只给模型」用，改 frontmatter 的 `disable-model-invocation` 与 `user-invocable`，面板不额外提供开关（平台也没有单技能的启停接口）。
- 目录名与 frontmatter 的 `name` 不一致时以 frontmatter 为准，保存后会给出提醒。
- 面板按**工作目录**解析项目级根，不按会话：`session/list` 的结果先按 cwd 去重（Windows 下忽略大小写与结尾分隔符），同一目录的多个对话合并成一项，默认取最近活动的目录；目录多于一个时标题区出现 `目录` 下拉框（值是该 cwd，不是 sessionId），切换即用该目录重新解析，`refresh` 保留当前选中目录，选中目录消失才回落到最近目录；没有会话时只提示、不猜测目录。
- 根按钮的选中值如果不在当前目录的根列表里（例如先在一个目录点了根、再切到别的目录），按 `全部` 处理，避免"总数 N 条但列表空着"的假空态；搜索结果为空和真的没有技能用不同文案。
