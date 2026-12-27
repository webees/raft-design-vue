# 上游同步

[English](../en/upstream-sync.md) | **简体中文**

## 锁定上游

`tooling/upstream/upstream.lock.json` 记录本移植版本对照的确切提交，当前为
`botiverse/raft-design@828a97be`。每个同步文件还记录 SHA-256，可检测局部
篡改。

## 同步范围

以下同步输入禁止手改：

- `design/**` Markdown 与字体文件（上游文档，仅英文）
- `tokens.json`、`themes.json`、上游字体 CSS 及其生成的 foundation/theme CSS 输入
- `tooling/upstream/UPSTREAM-LICENSE` 与 `UPSTREAM-NOTICE.md`
- 上游 `packages/ui/src/styles.css` 经规范化写入
  `packages/ui/src/upstream-styles.css`，并保留锁定提交的文件头；具体规范化
  规则见 `tooling/upstream/src/sync.ts`

手写代码永不被覆盖：`packages/ui/src/components/**`、`apps/docs/**`、
`tooling/**` 与全部测试归本仓库所有。

## 命令

```bash
bun run fetch:upstream   # 仅落盘锁定快照（CI 使用）
bun run sync:upstream    # 拉取锁定提交（或最新）并更新同步输入
bun run check:upstream   # 报告相对上游 main 的漂移
bun run check:parity     # 组件覆盖：118 / 118（0 个计划中），无未登记目录
bun run check:audit      # 对照快照审计 recipe、类名与 props
```

## 升级流程

1. `bun run sync:upstream` — 更新锁文件、`design/`、令牌、主题与同步 CSS。
2. 审阅生成的 diff，执行 `bun run build:tokens` 重新生成令牌。
3. 运行 `bun run verify`。
4. 按检查结果移植新增组件或 recipe。
5. 为用户可见变更添加 changeset，使用 `-s` 提交。

`check:parity` 在上游存在组件目录但本地缺少 Vue 实现（或本地目录未登记
清单）时失败。`check:audit` 比对 recipe 类名字符串与 props 表，并区分
有意差异与漂移。

## 已知差异（有意）

- Reka UI 取代 Base UI 作为无头层。
- Base UI 回调的第二个 `ChangeEventDetails` 参数（例如
  `onValueChange(value, details)`、`onOpenChange(open, details)`）在
  Reka 适配层中不转发；Vue props 只接收值本身。
- Lucide Vue Next 取代 Lucide React 提供图标。
- 字体本地打包，不从 CDN 加载。
- 不附带上游 Raft logo、Agent sprites、reaction 素材与 Otter 插画文件；
  兼容命名的 logo/Otter 组件使用本移植原创的中性素材。
- `Dialog` 在 Reka `DialogContent` 内绘制手机 sheet，没有 Base UI
  `Popup.sheet` 的 portal 边界。sheet 定位改用 `data-sheet` 样式，固定定位
  子元素对齐卡片而非 sheet 外框。
- `DialogNav` 把上游 `render` prop 映射为 `ScrollArea` 的 `as`。
- 拖拽占位使用 `DropPlaceholder`（`SortableTabs`、`DraggedSlot`）而非上游
  `PLACE_STYLE`，动画首尾帧略有差异。
- 拖拽由本地指针/键盘引擎驱动而非 dnd-kit；浮层仍按共享 `DRAG_SETTLE`
  token（160 ms）过渡 `left`/`top` 到目标落点（drop）或原位（cancel），
  在 `prefers-reduced-motion` 下跳过滑落动画。
- Reka portal 暴露 `--reka-*` 变量；`Popover`、`Tooltip`、`PreviewCard`、
  `Select`、`Combobox` 将其别名为上游的 `--available-width/-height`、
  `--anchor-width` 与 `--transform-origin`。
- Reka 的 `CollapsibleContent` 高度变量为
  `--reka-collapsible-content-height`；`MessageActionCard` 别名为
  `--collapsible-panel-height` 并保留上游过渡，含 Reka 不发出的
  `starting-style`/`ending-style` 关键帧。
- Base UI 的 `data-open`、`data-closed`、`data-panel-open` 在 Reka 下变为
  `data-state="open|closed"`；recipe 保留上游选择器以满足字符串对齐，并补充
  `data-[state=...]` 等价规则。
- `SelectContent` 自带 portal，因此再包 `SelectPortal` 合法但非必需。
- `ComboboxList` 渲染在带绝对沟槽的 scroll-area 框架内；
  `ComboboxContent` 将 Reka 的 `--reka-combobox-content-*` 变量做别名。
- 框架弹层使用与上游相同的计算矩形边界；floating-ui 运行时接受 rect，
  Reka 的 prop 类型只声明元素，因此公开的 `collisionBoundary` 仍为
  `Element | Element[]`，内部矩形边界原样透传。
- Dialog 与 AlertDialog 会为自己的子节点重置 sheet 作用域，使 sheet 内打开
  的对话框按普通对话框渲染，对应上游 `DialogSheetReset`。
- 菜单弹层使用本地 `MenuScroll` 框架（`ScrollArea` + 渐变 + pinned-footer
  宿主）替代 Base UI 内置菜单滚动；`DropdownMenuPinnedFooter` 与
  `ContextMenuPinnedFooter` 通过 `MenuPinnedFooter` 渲染。
- 弹层锚点隐藏由 `usePopupPositioner` 自行写入 `data-anchor-hidden`，未使用
  Base UI 内部锚点追踪。
- 上游 118 个组件目录已全部移植。最近完成的批次包括 `Quote`、
  `SiteDomain`、`Timecode`、`PageLoadingLine`、`Pane`、`PaneDropOverlay`、
  `Scrubber`、`VideoControls`、`Tab`、`TabBar`、`TagFilter`、`PanelStack`、
  `PaneGrid`、`FilterMenu`、`CornerTag`、`OriginBand` 与 `AvatarOrigin`。

## 为什么不直接跟踪 `main`

上游持续变化会让视觉 diff、声明快照与 props 表无法复现。锁定提交为所有
检查提供稳定基准；升级是一次显式提交，同时更新锁文件与审计基线。
