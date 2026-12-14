# 技能面板 · 使用与排错

## 位置
侧边栏 → **技能**（图标是一页带勾的文档）。

## 界面
1. **标题区**：`技能` + 一行说明 + 当前解析到的工作目录。侧边栏面板本身没有会话作用域，所以按**工作目录（文件夹）**来算项目级根：同一文件夹里的多个对话会合并成一个目录项，默认取最近活动的那个目录；存在多个不同目录时，标题区会出现 `目录` 下拉框，切换即换一套项目级根（`刷新` 会保留当前选中的目录）。
2. **工具栏**：搜索框（匹配名字/描述/适用场景/路径）、`刷新`、`新建技能`。
3. **根切换**：`全部`／`项目级 · .dsh/skills`／`项目级 · .agents/skills`／`用户级 · ~/.dsh/skills`；目录不存在时按钮的悬停提示会写出来。
4. **技能行**：名字（+`仅用户可调用` / `格式有问题` 徽标）、description、`适用：…`（有 whenToUse 时）、绝对路径，右侧 `复制 /name`、`复制路径`、`编辑`、`删除`。
5. **编辑器**：等宽字体显示完整 `SKILL.md`，实时校验 frontmatter；有问题时按钮禁用并列出原因。

## 常见操作
- **在对话里用某个技能**：点 `复制 /name`，粘到输入框，发送。
- **改一个技能**：`编辑` → 改 → `保存`。写盘后技能系统自己的目录监听会重新发现，**不需要重启**。
- **新建**：`新建技能` → 改内容（模板自带 frontmatter）→ `保存`；路径由根 + frontmatter 的 `name` 决定：`<root>/<name>/SKILL.md`。
- **删除**：`删除` → 变成 `确认删除` → 再点一次。删除后若目录空了会一并清掉。
- **控制调用面**：想只给用户用就在 frontmatter 加 `disable-model-invocation: true`；想只给模型用加 `user-invocable: false`。

## 写入失败时
| 提示 | 含义 | 处理 |
| --- | --- | --- |
| `skill frontmatter is not usable: missing-name / bad-name / missing-description` | 名字或描述不合规 | 补 `name`（kebab-case）与 `description` |
| `path is outside the skill roots` | 目标路径不在三个技能根内 | 用面板内的根切换来定位文件 |
| `the skill file changed since it was opened; reopen it` | 文件在面板外被改过 | 重新 `编辑` 再保存，避免覆盖 |
| `skill file is larger than 524288 bytes` | 超过 512KB | 拆分或精简 |
| `remote namespace skillManager is not mounted` | 插件的前端没挂上自带的 Remote 命名空间 | 刷新窗口；仍失败则看 DSH 控制台 |
| `active Service "skillManager" is unavailable` | Host 半没激活 | 在插件页看 `skill-manager` 行是否 active |

## 两个已经踩过的坑（维护者须知）
1. **不要用 `link:` 安装这个插件**。link 的工作区目录没有 `node_modules`，Host 半 import `@deepseek-ai/dsh-typert-protocol` 会直接 `ERR_MODULE_NOT_FOUND`；改用 tarball 安装（依赖会被装进 profile）。
2. **对 `link:` 安装的 bundle 执行 `remove_bundle` 会清空它指向的工作区目录**。改安装方式前先备份源码。
3. **Host 半改完后，Loader 会按 URL 缓存模块**，重装/关开行都不生效。验证新 Host 代码的办法有两种：重启应用，或换一个 Host 入口文件名（`host.js` → 新名字）触发重新 import。前端半只需刷新窗口即可。
