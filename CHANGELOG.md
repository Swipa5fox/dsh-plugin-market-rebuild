<div align="center">

<h1>更新记录</h1>

<p>本仓库从 <a href="https://github.com/99galaxy/dsh-plugin-market">@99galaxy/dsh-plugin-market</a> 1.2.2 二开，版本号按最小递增：0.1.0 → 0.1.1 → … → 0.1.9 → 0.2.0。</p>

</div>

## 0.2.4

- 新增「按趋势（近期增速）」排序：本机记录每个插件的下载量与星数变化，按天算增速而不是总量。
- 新增「存疑」标记：按插件自身体量判断是否偏热（至少 2 天窗口；星数涨 ≥ 25 且涨幅 ≥ 15%，或下载涨 ≥ 300 且涨幅 ≥ 25%），区分 `spike-both` 与 `stars-only`，详情页写出具体数字与依据。
- 列表卡片显示每个插件的近期增速标签。

## 0.2.3

- 「无法判断版本」的提示从「可更新」页挪到「已安装」页。

## 0.2.2

- 搜索边打边查：停顿 200ms 后发请求，清空立刻回到全量；回车与「搜索」按钮仍可立即触发，两者不重复发请求。

## 0.2.1

- 安装、更新、一键更新、卸载完成后自动重载 profile 并刷新页面；重载失败保留当前页面并提示手动重载。

## 0.2.0

- 配色跟随宿主主题：主按钮与链接改用 `--dsw-alias-brand-primary-new-color`，chip/标签页底槽/输入框/命令块改用 `bg-module-platform`，卡片与面板描边提到 10% 的 `border-l2` 并加极浅投影。

## 0.1.9

- 目录与云端比对：本地缓存过期后先显示缓存，host 在后台发起校验；页面 5 秒后首次检查、之后每 20 秒最多 12 次，校验完成后自动更新，翻过页的列表不会被重置。
- 例行校验用 info 提示，只有真的回退到镜像/npm 快照/CDN/旧缓存时才用 warn。

## 0.1.8

- 语言切换支持三种写法：相对路径、绝对 GitHub 地址、原始 HTML 锚点。

## 0.1.7

- 版式重做：标题区 + 吸顶两行工具栏 + 自适应卡片网格（最窄 340px），图标改为内联 SVG。

## 0.1.5

- 新增卸载：`market-core.mjs` 的 `remove` 动作 + `/swipa5fox-market/uninstall` 路由；卸载同时从 `dsh.profile.bundles` 移出。

## 0.1.1

- 目录抓取/缓存重写为云端优先：官方站点 → npm 快照 `dsh-plugin-catalog` → jsDelivr → gh-proxy 镜像。
- `index.js` 的新鲜度判断改为读 `catalog.meta.json`，把 `catalogCheckedAt`、`catalogRevalidateMs` 下发给界面。

## 0.1.0

- 基于上游 1.2.2 重写客户端：卡片列表、详情页、README 实时加载与渲染、安装与更新。
- 插件 id 与路由前缀改为 `swipa5fox-market`，与上游包区分。
