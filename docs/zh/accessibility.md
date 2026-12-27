# 可访问性

[English](../en/accessibility.md) | **简体中文**

Raft Design Vue 遵循[上游可访问性规范](../../design/foundations/accessibility.md)；
组件存在 WAI-ARIA Authoring Practices 时按该约定实现。本页区分已自动验证与尚未验证
的内容，不构成 WCAG 或辅助技术认证。

## 自动化证据

- `packages/ui/src/test/accessibility.browser.test.ts` 在 Chromium、Firefox 与
  WebKit 上用 axe-core 的 WCAG 2.0–2.2 A/AA 规则扫描 Button、Field、Checkbox、
  Switch、Tabs，以及打开的 Dialog、DropdownMenu、Select 列表与 Popover；并断言
  代表性表单与导航样本在亮暗两种模式下均被扫描，紧凑的 Checkbox 与 Switch 保持
  24px 指针目标。
- `packages/ui/src/test/token-contrast.test.ts` 从 `tokens.json` 计算亮暗两种模式的
  WCAG 对比度：正文与次级文字（含提示文字）在表面、柔和色调与 HUD 上不低于 4.5:1；
  状态文字在各层上不低于 4.5:1；贴纸底色上的墨色文字不低于 6.8:1。
- 浏览器行为测试覆盖键盘操作、焦点顺序与归还、Escape 与 Tab、RTL 及指针/触摸几何。
  仅依赖 CDP 的指针与触摸用例只在 Chromium 运行，Firefox 与 WebKit 会跳过这些用例。
- `packages/ui/src/test/environment.browser.test.ts` 在 Chromium、Firefox、WebKit 中
  验证 RTL Tabs 横向滚动器的逻辑溢出边缘，验证长 Banner 在 200% 缩放下不溢出，
  并用 Chromium forced-colors 模拟断言键盘焦点轮廓可见；它还断言 Toast 为前台与
  后台通知输出可访问的 `alert` / `status` live region。`ThemeProvider` 的 `dir`
  属性同时驱动 Reka 方向上下文和文档的布局方向。

## 自动扫描的已知边界

- 模态的 `role=menu` 与 `role=listbox` 层会把其余应用内容标记 `aria-hidden` 并限制
  焦点；这两个角色不允许 `aria-modal`，因此 axe 会对被隐藏的应用根节点报告
  `aria-hidden-focus`。测试先断言模态标记与焦点位于弹层内，再扫描弹层子树。
- axe-core 与 token 对比度测试覆盖代表性样本与文档中的颜色配对，而非全部组合。

## 本周期未验证

- 人工读屏（VoiceOver、NVDA、JAWS）。
- 真机测试（iOS Safari、Android）。
- 完整的强制颜色 / 高对比度模式、完整的 200% 缩放或 400% 重排覆盖，以及文字间距
  覆盖；环境套件只覆盖一个焦点样本和一个缩放后的长内容样本。
- 完整 WCAG 2.2 AA 符合性。

提交可访问性问题时请附浏览器、操作系统与辅助技术版本。
