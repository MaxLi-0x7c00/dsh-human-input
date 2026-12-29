# 我的输入（@ilyai08/dsh-human-input）

统计你在 DeepSeek Harness 里亲手输入的文字：输入框下方会实时显示本会话的字数胶囊（键盘图标 + 「N 字」），左侧菜单提供一个整页的「我的输入」面板，汇总全部会话的输入量和每日、每小时分布。

## 使用

- **本会话胶囊**：输入框下方显示键盘图标和「N 字」（不再带「我的输入」前缀，悬停提示与读屏标签仍说明用途）。点击后只弹出**本会话**的明细：标题行显示消息条数与总字符，列表显示平均每条字数、最长一条字数、首次与最近输入时间。没有人工输入时不显示。
- **全部会话页面**：左侧菜单点「我的输入」打开整页面板，所有数字和图表都以**你输入的字数**为主，可切换时间范围：
  - 范围按钮：**今天 / 近 7 天 / 近 30 天**（默认近 7 天），右侧保留一行「全部时间」总计作参考；
  - 当前范围的概览：总输入字符、消息条数、平均每条字数、活跃天数（有输入的天数）、会话数；
  - **每日输入字数**柱状图（按宿主本地日期，带纵轴刻度和参考线），显示所选范围内的每一天；
  - **24 小时输入字数分布**（按宿主本地小时），同样跟随所选范围；
  - 当前范围内输入最多的会话列表（标题或短 id、字数、消息数，最多 20 个）。
- **首次统计与增量缓存**：第一次打开整页面板时会在后台只读扫描全部历史会话，期间显示「正在统计历史输入… 已扫描/总数」和进度条。扫描结果会写入本地缓存 `$DSH_HOME/storages/human-input/overview-cache.v1.json`（`DSH_HOME` 默认 `~/.dsh`）：之后再次打开或重启应用时，只重新读取**新增、正在打开、或修订号已变化**的会话，其余会话直接复用缓存，通常几秒内完成。点「重新统计」同样只重读有变化的会话；缓存版本或时区变化、文件损坏时会自动退回全量扫描。
- **侧栏开关**：在「插件」页找到「我的输入」，配置区有「在左侧显示“我的输入”入口」开关。关闭会同时隐藏左侧菜单入口和整页面板；再开启即时恢复；输入框下方胶囊不受影响。

## 统计口径

- 只统计 `user/message` 中 `data.source.kind === 'user'` 的人工消息，并且只统计 `seq >= inheritedEventCount` 的事件；fork、侧聊等会话继承的种子前缀不计。
- `origin === 'subagent'` 或 `delegationDepth > 0` 的子代理会话整段排除；侧聊会话（`origin: 'side'`，`delegationDepth` 为 0）计入它自己的新消息。
- 总字符数是所有 `text` 块的 Unicode 码点数（中文、英文、数字、标点、空白都计入）。只统计文本块，不统计图片、文件附件、草稿、审批点击和 `ask_user_question` 回答。
- 不区分汉字与英文：所有文本统一按字符（Unicode 码点）计，一个汉字、一个字母、一个数字或标点都算 1 个字符。宿主侧接口与投影仍保留汉字/英文词分项字段，但界面不展示。
- 每条合格人工消息计 1 条；纯图片无文字消息计消息数 1，但字符数为 0。
- 「最长一条字数」= 本会话中单条合格人工消息的最大字符数（纯图片消息为 0）。
- 页面的「平均每条字数」= 人工输入字符总数 ÷ 消息条数。对话轮次（`turn/start`）仍由宿主侧接口统计保留，但界面不再展示，避免与输入条数混淆。
- 时间和分桶都使用 **Host 本地时区**，不依赖浏览器时区。
- 全局「会话数」只计至少有一条合格人工消息的会话。

## 配置

插件行 id 为 `human-input`，配置文件里的字段是 `showSidebarEntry`（布尔值，默认 `true`，实时 volatile 设置）。通常直接在「插件」页开关即可，无需手改。

## 安装

仓库根目录就是插件目录（`package.json` 声明了 `dsh.bundle.patch`），没有构建步骤，克隆下来即可安装。

- **从 npm**（推荐，安装最快）：在「插件」页 → 添加插件，输入 `@ilyai08/dsh-human-input`；或命令行：

  ```sh
  dsh plugin --profile <profile> add @ilyai08/dsh-human-input
  ```

- **从 GitHub**：在「插件」页 → 添加插件，输入 `github:MaxLi-0x7c00/dsh-human-input`；或命令行：

  ```sh
  dsh plugin --profile <profile> add github:MaxLi-0x7c00/dsh-human-input
  ```

- **从本地目录**：克隆后，在「插件」页选择该目录安装。
- 插件运行时不需要额外 npm 依赖，Host 侧的 schemastery 从 DSH 安装目录加载。
- 需要 DSH ≥ `0.4.0-rc.1`，见下方[兼容性](#兼容性)。

## 开发

```sh
npm test        # node --test test/，单元测试
```

源码即安装目录（无构建步骤）；Host 侧改动重载插件生效，客户端改动刷新页面生效。

### 发布流程（维护者备忘）

1. 改版本号后 `npm publish`（`publishConfig.access` 已设为 `public`）。
2. 给 GitHub 仓库打 tag：`git tag v<版本> && git push --tags`。
3. 提交收录 PR 前，确认仓库带 `dsh-plugin` topic 且创建满 1 天（市场收录要求）。

### 收录到 dsh 市场

市场（dshmarket 插件或 dshmarket.com）的条目来自社区注册表 **awesome-dsh-plugin**，不要向市场仓库直接提交条目。做法：向 <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin> 提 PR，只新增一个文件 `data/plugins/MaxLi-0x7c00__dsh-human-input.yml`：

```yaml
url: https://github.com/MaxLi-0x7c00/dsh-human-input
name: MaxLi-0x7c00/dsh-human-input
category: usage
description:
  en: Tracks the characters you type per session with a composer pill and per-session details, plus an all-session input overview with daily and hourly charts.
  zh: 统计你在每个会话中输入的字数，提供本会话明细弹层和按日、按小时的全部会话输入概览。
```

- 必填 `url`、`name`、`category`、`description.en`（一句话、以句号结尾）；`description.zh` 可选。名称含 `: ` 时需用单引号包住整行。
- 一个 PR 最多 3 条；不要手改生成的 README；合并后市场和插件站通常一天内收录。
- 目录要求：仓库有真实可用代码、带 `dsh-plugin` topic、创建满 1 天、`package.json` 有 `dsh.bundle` 清单（本仓库已满足）。
- 收录后可在「插件」→「发现」搜索「我的输入」一键安装。

### 可选：发布到 npm（安装更快）

市场优先使用 npm 包，其次作者 Release tarball，最后才拉 GitHub 源码。要发 npm：

1. 把包名从 `@local/dsh-human-input` 改成你拥有的发布名（如 `dsh-human-input` 或 `@<你的 npm 用户名>/dsh-human-input`），并同步修改 `cordis.patch.yml` 中的 `name`（以及本地已安装的旧包名，需要先移除旧包再安装新包）。
2. 在 `package.json` 补 `license`、`repository`；`files` 已列好需要发布的内容。
3. 执行 `npm publish --access public`（带 scope 时必须 `--access public`）。
4. 发布前运行 `npm test`（即 `node --test test/`）确认通过。

## 兼容性

- 声明：`package.json` 的 `engines.dsh` 为 `^0.4.0-rc.1`，即 **DSH ≥ 0.4.0-rc.1 且 < 0.5.0**（`engines.dsh` 为 SemVer 范围，DSH 安装与启用时按运行版本校验，不满足会以 `incompatible-version` 拒绝）；声明存在时不再检查 `peerDependencies`。
- 已验证：`0.4.0-alpha.1`（开发时）与 `0.4.0-rc.1`（当前运行版本）。
- 未验证：`0.2.x`、`0.3.x` 系列；这些版本默认会被插件管理器拒绝（除非显式版本豁免）。若需要放宽到更早的 DSH 版本，需要先针对对应版本实测后再改 `engines.dsh`。
- 为什么不是多段范围：像 `>=0.2.0-rc.2 || >=0.2.1-rc.2 || >=0.2.2-rc.1 || >=0.3.0-rc.5 || >=0.4.0-rc.1` 这种写法，用于声明**跨多条次版本线**都验证过的插件（每段对应一条已实测的版本线）。本插件目前只验证了 0.4 线，所以用单个 `^0.4.0-rc.1` 覆盖 0.4.0-rc.1 到 0.4.x；以后若验证了 0.3 线，可改为 `>=0.3.0-rc.5 || >=0.4.0-rc.1`。
- 不需要单独安装 Node 依赖；插件随宿主自带的 Node 运行。

## 限制

- 历史扫描只读本地会话存储；不监听新消息来刷新整页数据，需要点「重新统计」或重开页面。
- 增量缓存只在宿主提供 `sessionPersistence` 修订号时生效；无法取得修订号时会退回每次全量扫描。删除 `overview-cache.v1.json` 可随时重建。
- 统计不包含 `subagent` 会话和 seed 继承内容，因此不会与全部会话日志的原始行数相同。
