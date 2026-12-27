# 对齐基线

[English](../en/parity.md) | **简体中文**

本移植版本的对照对象、审计方式，以及任何改动都不得跌破的下限。本文件
合并了此前的基线文档与逐组件审计说明。

## 上游

|          |                                            |
| -------- | ------------------------------------------ |
| 仓库     | `botiverse/raft-design`                    |
| 提交     | `828a97be86d57979b11c7499ac4893d2f4192d21` |
| 同步输入 | 221 个文件（`tooling/upstream/upstream.lock.json`） |

## 覆盖范围

| 检查项                         | 结果                                      |
| ------------------------------ | ----------------------------------------- |
| 已移植上游组件目录             | 118 / 118（100%，0 个计划中）             |
| 已导出上游公共类型             | 1142 / 1142                               |
| 已移植 `index.ts` 入口         | 118 / 118                                 |
| 计划中的上游组件               | 无                                        |
| 未登记本地组件目录             | 0                                         |
| 缺失 recipe 槽位               | 0                                         |
| 缺失 recipe 类名 token         | 0（逐组件多重集审计）                     |
| 本地独有（Reka 等价）选择器    | 记录于[上游同步](./upstream-sync.md)      |

## 验证

```bash
bun run verify
```

顺序：`check:parity → check:audit → check:behavior → check:recipes →
check:docs-links → check:static → check:lockfile → check:audit-state → lint →
typecheck → check:api → check:props → test:tooling → test → test:browser →
check:visual → build → measure:docs-first-paint → check:tree-shaking →
check:consumer-ssr → check:consumer-types → check:package-consumer`。

`check:parity` 与 `check:audit` 强制保证上面的稳定组件面。`test:coverage`
强制语句 90%、分支 85%、函数 90%、行 90% 的覆盖率门槛。测试数量和源码
行数取决于当前工作区，因此不在文档中重复记录；交付体积预算由
`check:tree-shaking` 强制执行并在下方记录。改动后本地复测其余指标：

```bash
bun run verify
bun run check:tree-shaking
bun run --cwd packages/ui test:coverage
bun run check:duplicates
bun run check:unused
find packages/ui/src \( -name '*.ts' -o -name '*.vue' \) \
  ! -name '*.test.ts' ! -name '*.generated.ts' ! -name 'auto-imports.d.ts' \
  ! -path '*/test/*' | xargs wc -l
bun run build
du -sk packages/ui/dist apps/docs/dist
```

### 视觉对齐

`check:visual` 使用清单中的 compact 视口与触摸指针，在浅色和深色主题下
渲染锁定的 19 个上游 `vcase` 组件组合（共 38 张截图）。它用 Rsbuild 重新
构建隔离的 fixture 应用，等待锁定字体与布局后，与同一提交的上游 Chromium
golden 逐像素比较。每张 screenshot 的差异像素不得超过 0.5%（通道容差 24），
差异边界不得超过 2 px。

golden 位于被忽略的上游快照中；运行该检查前需执行 `bun run fetch:upstream`。
CI 与发布工作流都会在 `bun run verify` 前完成这一步。脚本还会校验本地
fixture 列表与锁定的 `vcase.manifest.json` 完全一致，避免上游新增或删除
case 后静默遗漏。脚本使用上游 `vcase` 的 Chromium 渲染参数
（`--force-color-profile=srgb`、`--font-render-hinting=none`、
`--disable-lcd-text`、`--disable-skia-runtime-opts`、`--hide-scrollbars`），
避免字体栅格化和滚动条在不同宿主上发生漂移。

### 交付预算

发布评审记录以下上限，使体积增长保持可见：

| 产物                         | 2026-12-27 实测                   | 上限                 |
| ---------------------------- | --------------------------------- | -------------------- |
| 库 ESM（全导出）             | 1,125.7 kB 原始 / 271.6 kB gzip   | 420 kB gzip          |
| 发布的 `styles.css`          | 435.1 kB 原始 / 65.6 kB gzip      | 80 kB gzip           |
| 文档构建总量                 | 4,652.8 kB 原始 / 1,608.6 kB gzip | 1,800 kB gzip        |
| 文档入口 JS + CSS（首屏）    | 1,118.7 kB JS / 73.8 kB CSS gzip  | 合计 1,300 kB gzip   |
| 文档首屏（本机 Chromium）    | FCP p50 164 ms / LCP p50 164 ms   | 仅记录，不设通用门槛 |

首屏入口指 `apps/docs/dist/index.html` 引用的 `lib-vue`、路由脚本与样式表；
字体仍延迟加载。
首屏耗时另记录在
`docs/evidence/performance/2026-12-27-docs-first-paint.json`：在 Darwin arm64
上使用 Chromium 161 对未压缩本机 HTTP 连续测量三次。该结果是本机观测值，
不是跨机器硬门槛。

库体积预算由生产压缩后的独立 Rsbuild 消费者测量：导入全部公开导出并外置运行时依赖。
`check:tree-shaking` 还验证 TextSans、Button 与 `wip` Button 导入均低于
20 kB gzip，FilterMenu 低于 60 kB，发布 CSS 低于 80 kB。

## 审计方法

`packages/ui/src/components` 下每个组件按四个维度检查：

```bash
bun run tooling/upstream/src/audit.ts          # 导出、data-slot、字面类名
bun run tooling/upstream/src/audit-recipes.ts  # recipe 类名多重集
bun run check:parity                           # 118/118 已移植，0 个计划中
bun run check:api                              # 上游类型可解析
```

`audit.ts` 输出 `missingSlots`、`missingExports`、`missingClasses`、
`missingProps`；加 `--json` 输出机器可读结果。只有三类差异被接受：

1. **无头层属性名** — Reka 用 `data-state`，Base UI 用 `data-open` /
   `data-checked` / `data-pressed`。recipe 保留上游选择器并补充 Reka 等价
   规则。
2. **CSS 变量** — Reka 的 `--reka-*` 在组件边界别名为上游名称。
3. **组合辅助** — Reka 合并 positioner 与 popup 时，positioner 类加在外层，
   popup 类加在内层 `data-slot` 元素。

其它一律视为缺陷：缺失导出、缺失 `data-slot`、主题未生成的 utility，或
漂移的 recipe 字符串。

## 静态审计

以下检查成本低且必须保持干净（源码模式规则由 `bun run check:static` 强制）：

- 每个 `v-for` 都有 `:key`
- 无 `as any`、`as never`、`@ts-ignore`、`TODO`、`FIXME`
- 组件内无 `v-html`、`JSON.parse`、`localStorage`、`Math.random`
- 每个组件级 `addEventListener` 都有对应移除路径
- 不修改 prop；不从响应式对象解构 props
- 调用方 `class` 只到达组件根一次
- 调用方 `data-slot` 覆盖组件默认值
- 每个 `defineEmits` 条目都会被触发，每个声明的 prop 都被读取
- 每个 Markdown 链接都指向存在的文件与标题（`check:docs-links`）
- 每个受跟踪文件都通过 Biome 格式检查（`bun run lint`）

## 组件清单

| 分组     | 组件族                                                                   |
| -------- | ------------------------------------------------------------------------ |
| 操作     | `Button`、`TextLink`、`KbdButton`、`IconTile`、`ToggleGroup`             |
| 展示     | `Badge`、`Card`、`Avatar`、`Kbd`、`Status`、`Progress`、`Spinner`、`Skeleton`、`Separator`、`Text`、`InlineCode`、`Meter`、`FilterChip`、`SaveStatus` |
| 表单     | `Input`、`Label`、`Field`、`Checkbox`、`Switch`、`RadioGroup`、`Textarea`、`FormSection`、`InputGroup`、`SegmentedControl`、`Select`、`ChoiceList` |
| 内容     | `CodeBlock`、`CopyableCode`、`Banner`、`EmptyState`、`Timeline`、`Markdown`、`FilePreview`、`Files` |
| 导航     | `Tabs`、`Steps`、`AppRail`、`MobileNav`、`SearchTrigger`、`SearchShell`  |
| 浮层     | `Tooltip`、`Popover`、`DropdownMenu`、`ContextMenu`、`Dialog`、`AlertDialog`、`Drawer`、`Lightbox`、`Toast`、`NotificationCenter`、`AnnouncementDialog`、`PreviewCard`、`CoachMark`、`SelectionToolbar` |
| 数据     | `Table`、`DescriptionList`、`ListRow`                                    |
| 布局     | `Resizable`、`ScrollArea`、`Panel`、`ConversationPanel`、`ProfilePanel`、`ThreadPanel`、`AppShell`、`WebTopBar` |
| 任务     | `TasksPanel`、`TaskCard`、`TaskList`、`TaskBoard`、`TaskDnd*`、`TaskCompletionControl`、`TaskDrag*` |
| 消息     | `MessageItem`、`MessageList`、`MessageReplies`、`MessageEmbed`、`SystemMessage`、`MessageActionCard`、`MessageForwardedBundle`、`ActivityInbox`、`InboxItem`、`Composer` |
| 协作     | `CommentMargin`、`CommentCard`、`CommentEntry`、`CommentMarker`、`DragScope`、`Draggable`、`Droppable`、`DragLift`、`DropPlaceholder`、`PullToRefresh` |
| 品牌     | `RaftLogo`、`RaftWordmark`、`RaftLogoLockup`                             |

机器可读清单见 `tooling/upstream/component-manifest.json`。
