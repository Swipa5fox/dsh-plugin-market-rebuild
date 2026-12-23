<div align="center">

<h1>DSH 插件市场</h1>

<p><strong>在 DeepSeek Harness 侧边栏里浏览、安装、更新、卸载插件。</strong></p>

<p>
  <a href="https://www.npmjs.com/package/@swipa5fox/dsh-plugin-market"><img alt="npm version" src="https://img.shields.io/npm/v/@swipa5fox/dsh-plugin-market?style=flat-square&label=npm&color=0b7ad0"></a>
  <a href="https://github.com/Swipa5fox/dsh-plugin-market-rebuild/releases"><img alt="release" src="https://img.shields.io/github/v/release/Swipa5fox/dsh-plugin-market-rebuild?style=flat-square&label=release&color=8b5cf6"></a>
  <a href="./LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-3aa675?style=flat-square"></a>
  <a href="https://github.com/99galaxy/dsh-plugin-market"><img alt="based on" src="https://img.shields.io/badge/%E4%BA%8C%E6%AC%A1%E5%BC%80%E5%8F%91-%4099galaxy%2Fdsh--plugin--market%401.2.2-8957e5?style=flat-square"></a>
  <a href="./package.json"><img alt="dsh" src="https://img.shields.io/badge/DSH-%3E%3D0.1.5--rc.1-6b7280?style=flat-square"></a>
</p>

<p>基于 <a href="https://github.com/99galaxy/dsh-plugin-market">@99galaxy/dsh-plugin-market</a> <strong>1.2.2</strong>（MIT）的二次开发版：<br/>
前端整页重写，目录缓存改为云端优先，补上卸载与趋势排序。</p>

![插件市场列表页](docs/preview/list.webp)

</div>

## 目录

- [这是什么](#这是什么)
- [效果截图](#效果截图)
- [安装](#安装)
- [使用](#使用)
- [基于什么二开](#基于什么二开)
- [目录缓存](#目录缓存)
- [路由](#路由)
- [目录结构](#目录结构)
- [开发与发版](#开发与发版)
- [许可与致谢](#许可与致谢)

---

## 这是什么

DSH 插件市场是装在 DeepSeek Harness 里的客户端插件：在左侧栏点「插件市场」，浏览社区插件目录（[awesome-dsh-plugin](https://awesome-dsh-plugin.com/) 收录的那份数据），看 README、分类与趋势，然后装、更、卸。

它不替你决定装什么，只把「目录 → 详情 → 安装命令 → 装完重载」这条路径做顺手：

| 你会用到 | 说明 |
| --- | --- |
| **列表** | 卡片网格，整卡可点；边打边查；分类、排序（Star / 下载 / 收录时间 / 近期增速）、状态可叠加筛选 |
| **详情** | 独立插件页：规格行、实时 README、安装面板、链接、同分类插件 |
| **更新** | 「可更新」页一键批量更新，带进度与失败清单 |
| **卸载** | 卡片与详情页都能卸，就地二次确认，只接受 manifest 里真实存在的包名 |
| **趋势** | 本机记录下载 / 星数变化，按插件自身体量判断「偏热」，依据写在详情页 |

> 这是社区项目，不是 DeepSeek 官方产品，也不代表官方背书。

---

## 效果截图

### 列表页

标题区 + 吸顶工具栏（标签页、搜索、分类 / 排序 / 状态）+ 自适应卡片网格；0.2.4 起每张卡片带近期增速。

![列表页](docs/preview/list.webp)

### 详情页

首屏规格行（★ / 下载 / 版本 / 收录 / 作者 / 已安装），左 README、右吸顶安装面板与链接、同分类插件。

![详情页](docs/preview/detail.webp)

### README 阅读器

浮层里排版阅读，可切「源码」看原始 markdown，可一键复制；Esc 或点遮罩关闭，右上角「仓库 ↗」跳 GitHub。

![README 阅读器](docs/preview/viewer.webp)

### 深色主题

配色全部走 `--dsw-alias-*` 主题 token，跟随宿主明暗主题。

<table>
<tr>
<td width="50%"><b>列表</b><br/><img alt="深色主题列表" src="./docs/preview/dark.webp" /></td>
<td width="50%"><b>详情</b><br/><img alt="深色主题详情" src="./docs/preview/dark-detail.webp" /></td>
</tr>
</table>

### 已安装、卸载与窄栏

已安装的插件在卡片与详情页都能卸载；460px 侧边栏宽度下自动收成单列，不横向溢出。

<table>
<tr>
<td width="50%"><b>已安装与卸载</b><br/><img alt="已安装标签页" src="./docs/preview/installed.webp" /></td>
<td width="50%"><b>460px 侧边栏下的单列布局</b><br/><img alt="窄栏单列布局" src="./docs/preview/narrow.webp" /></td>
</tr>
</table>

### README 语言切换

点「中文」就地换成 `README.zh.md`，标题标出当前文件名；目标文件不存在时保留当前 README 并说明原因。

<table>
<tr>
<td width="50%"><b>切换前</b><br/><img alt="语言切换前" src="./docs/preview/lang-before.webp" /></td>
<td width="50%"><b>切换后</b><br/><img alt="语言切换后" src="./docs/preview/lang-after.webp" /></td>
</tr>
</table>

### 目录后台校验

本地缓存过期时先显示缓存，提示条说明正在与云端比对，校验完成后页面自己更新，且不会把已翻过的列表重置回第一页。

![目录校验](docs/preview/catalog-sync.webp)

---

## 安装

| 项目 | 要求 |
| --- | --- |
| DSH | `>=0.1.5-rc.1 <0.4.0-0`（0.3.0 系列含预发布均可，硬停在 0.4.0 之前） |
| Node.js | `>=22.19` |
| 网络 | 首次打开需拉一次完整目录（约 9 MB）；源站限速时自动回退 npm 快照 / jsDelivr / gh-proxy |

**从源码（当前推荐）**

npm 上目前还没有发布这个包（仓库未配置 `NPM_TOKEN`，发布步骤会直接失败并报错）。先克隆再用本地目录安装：

```bash
git clone https://github.com/Swipa5fox/dsh-plugin-market-rebuild.git
# Linux / macOS
dsh plugin --profile desktop add file:$PWD/dsh-plugin-market-rebuild
# Windows（PowerShell / cmd）
dsh plugin --profile desktop add file:D:/GitHub/dsh-plugin-market-rebuild
```

**从 GitHub Release 附件**

每个 `v*` tag 都会由 Actions 打出 `.tgz` 并附在 Release 上，下载后：

```bash
dsh plugin --profile desktop add file:/path/to/swipa5fox-dsh-plugin-market-<版本>.tgz
```

> 目前 Release 附件还停在 `v0.2.4`；`0.2.5` 的修复（Windows 适配、重载按钮置灰、`/busy` 路由等）需要从源码安装，或等打新 tag。

**Windows 提示**

- 含空格的路径在命令行里要加引号：`dsh plugin --profile desktop add "file:D:/Program Files/xxx"`（插件市场界面复制安装命令时也会自动加）。
- 安装、卸载、重载走 profile 里的 pnpm，子进程不弹控制台窗口。

装好后左侧栏出现「插件市场」。首次打开拉一次完整目录，之后每 15 分钟只做增量校验。

---

## 使用

### 列表与筛选

- 卡片网格最窄 340px，整卡可点进详情；悬停上浮，简介两行截断。
- 搜索边打边查（停顿 200ms 发请求，清空立刻回到全量）；回车与「搜索」按钮仍可立即触发，两者不重复发请求。
- 标签页带计数：全部 / 已安装 / 可更新；空态是虚线框加图标与「清除筛选」。

### 详情页

- 分类眉标、28px 标题、胶囊规格、一句话简介；窄于 940px 自动收成单列。
- 安装命令按插件来源重算：`dsh plugin add <npm>@<version>` 或 `dsh plugin add github:owner/repo`，不照抄目录里写死的 `--profile web`。

### README

- 来源优先级：npm registry 的 `readme` → GitHub raw（`README.md`、`README.zh.md`、`readme.md`、`README.markdown`、`README.mdx`），按插件缓存。
- 内置渲染标题、列表、任务清单、引用、代码块、表格、图片、徽章、粗斜体删除线、链接；先剥 HTML 标签，只放行 http(s) 链接，不引入第三方依赖。
- 代码块用带缩进的围栏收尾也能正确闭合（npm 上不少 README 这么写）。
- 语言切换三种写法都认：相对路径、绝对 GitHub 地址、原始 HTML 锚点；只有与当前 README 同目录的文件才算「翻译」，monorepo 插件在自己的子目录里找。
- 阅读器浮层里切语言时浮层不关闭；目标文件不存在时保留原文并说明原因。

### 安装、更新与卸载

- 安装与更新走 profile 的 pnpm；「可更新」页有「一键更新全部（N）」，逐个装完并给进度与失败清单。
- 卸载在卡片和详情页都有入口，点一次变「确认 / 取消」就地二次确认；进行中按钮变成红字「卸载中…」。
- 客户端只递交 profile 依赖里真实存在的包名（`installedAs`），host 只接受 manifest 里已有的名字，其余回「包名不合法，已拒绝执行」。
- 卸载会同时把包从 `dsh.profile.bundles` 移出；装、更、卸完成后自动重载 profile 并刷新页面，失败则保留当前页面并提示手动重载。

### 趋势与存疑

- 每个插件的下载量与星数记在本机 `history.json`（只在与上次不同时写点，单插件最多 40 点、保留 120 天）。
- 「按趋势（近期增速）」按天算增速而不是总量，因为基线可能是 2 天也可能是 8 天。
- 「存疑」不是结论，按插件自己的体量判断：至少 2 天窗口，星数涨 ≥ 25 且涨幅 ≥ 15%，或下载涨 ≥ 300 且涨幅 ≥ 25% 才算偏热；两项都热是 `spike-both`，只有星热是 `stars-only`。
- 十万星的大仓库一周涨三百星不会被标，四十星的小仓库一周涨四十星会；详情页写出具体数字与判断依据，插件本身不会被隐藏。

---

## 基于什么二开

| | |
| --- | --- |
| 上游项目 | [99galaxy/dsh-plugin-market](https://github.com/99galaxy/dsh-plugin-market) |
| 上游版本 | `@99galaxy/dsh-plugin-market@1.2.2` |
| 上游许可 | MIT — Copyright (c) 2026 dsh-plugin-market contributors |
| 本仓库 | `@swipa5fox/dsh-plugin-market`，当前版本 `0.2.5` |
| 二次开发范围 | `client/client.js` 整页重写（515 → 2000+ 行）；目录抓取 / 缓存重写（云端优先 + ETag）；新增卸载与趋势排序；插件 id 与路由前缀改为 `swipa5fox-market` |

逐个文件的改动范围、sha256 与时间线记在 [NOTICE](./NOTICE)；客户端重写的完整 diff 在 [changes.patch](./changes.patch)，上游原始副本保留为 `client/client.js.orig-1.2.2` 以便比对。

上游的 MIT 许可继续适用于本修改作品，原始版权声明完整保留在 [LICENSE](./LICENSE)，未作删改。版本变化见 [CHANGELOG](./CHANGELOG.md)。

---

## 目录缓存

目录以云端为准，本地只是它的 HTTP 缓存：

- `~/.dsh/.dsh-plugin-market/catalog.json` —— 目录本体，页面直接读它（约 50 ms），不会被网络拖慢。
- `~/.dsh/.dsh-plugin-market/catalog.meta.json` —— 来源地址、ETag、最后一次云端校验时间。

每 15 分钟后台与云端比对一次：带 `If-None-Match` 拿到 304 时不重传约 9 MB，只更新校验时间；目录真的变了才整包下载一次。界面上的「云端目录校验于 …」就是这次比对的时间。

数据源按顺序尝试，任一成功即用：

| # | 来源 | 备注 |
| --- | --- | --- |
| 1 | 官方站点 `awesome-dsh-plugin.com/plugins.json` | 最新，支持 ETag；整包被限速，冷下载可能要几分钟 |
| 2 | npm 快照 `dsh-plugin-catalog` | 先读 `dist-tags`（约 40 KB），命中已发布版本就跳过整包，否则按版本固定到 jsDelivr |
| 3 | jsDelivr `@latest` | 不可变、边缘缓存 |
| 4 | gh-proxy 镜像 | 兜底 |

全部失败时继续用本地缓存并在界面上说明原因。环境变量 `DSH_MARKET_CATALOG_URL` 或启动参数 `--url` 可覆盖首选地址；`--max-age <毫秒>` 可临时调整比对间隔；`DSH_MARKET_DIR` 可改缓存目录。

---

## 路由

挂载在 `webServer` 上的五条路由（0.3.0 起与其它本地 HTTP 路由一样需要宿主 token 鉴权）：

| 路由 | 作用 |
| --- | --- |
| `GET /swipa5fox-market/list` | 目录分页、搜索、分类筛选、已安装状态 |
| `POST /swipa5fox-market/install` | 安装或更新插件（走 profile 的 pnpm） |
| `POST /swipa5fox-market/uninstall` | 卸载已安装的插件（只收 manifest 里已有的包名） |
| `POST /swipa5fox-market/reload` | 重载 profile |
| `GET /swipa5fox-market/busy` | 主机是否正在安装 / 卸载 / 重载，客户端据此置灰「重载 profile」 |

---

## 目录结构

```
index.js                      host 入口：路由、安装 / 卸载 / 重载、目录新鲜度
market-core.mjs               目录抓取与缓存：云端优先、ETag 校验、meta sidecar
client/client.js              Web 客户端（单文件，无构建步骤）
client/client.js.orig-1.2.2   上游 1.2.2 原始副本，便于 diff
changes.patch                 客户端重写的完整 unified diff
cordis.patch.yml              bundle patch
scripts/make-previews.py      从原始截图生成 docs/preview/*.webp
docs/screenshots/             原始截图
docs/preview/                 README 用的 WebP 预览图
.github/workflows/            release.yml（打 tag 发布）、check.yml（push / PR 检查）
NOTICE                        二次开发声明与改动清单
LICENSE                       上游 MIT 许可（原样保留）
```

---

## 开发与发版

### 本地开发

客户端没有构建步骤：`client/client.js` 是直接由 DSH 加载的单文件脚本，改完把本地目录挂进 profile 调试：

```bash
dsh plugin --profile desktop add file:$PWD
```

### 预览图

改截图或换图后重新生成 README 预览（需要 Pillow）：

```bash
python3 scripts/make-previews.py
```

### 发版

发版走 `.github/workflows/release.yml`：打一个 `v*` tag 即触发，Actions 里依次做语法与清单校验、`npm pack` 出 tgz、算 sha256、建 GitHub Release 并把 tgz 作为附件上传；如果仓库配了 `NPM_TOKEN` secret，再顺带 `npm publish --access public`。Release 说明由 CHANGELOG 里对应版本的小节自动生成。

```bash
# 1. 改 package.json 的 version，补 CHANGELOG 对应小节
# 2. 提交并打 tag
git tag v0.2.5
git push origin main v0.2.5
# 3. 等 Actions 跑完，Release 页面会出现 tgz 与校验值
```

`check.yml` 在 push / PR 时跑语法校验与 `npm pack --dry-run`，不发布任何东西。

---

## 许可与致谢

- 本仓库以 MIT 许可发布，见 [LICENSE](./LICENSE)。
- 上游：[99galaxy/dsh-plugin-market](https://github.com/99galaxy/dsh-plugin-market)，版权归 dsh-plugin-market contributors。
- 目录数据来自 [awesome-dsh-plugin](https://awesome-dsh-plugin.com/)；README 来自各插件的 npm / GitHub 仓库，版权归各插件作者。
- 二次开发的改动范围、时间线与校验和见 [NOTICE](./NOTICE)。
