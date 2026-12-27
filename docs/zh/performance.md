# 性能基线

[English](../en/performance.md) | **简体中文**

性能门禁在功能正确性之外记录虚拟化、渲染与生命周期成本。它通过 Playwright
运行真实无头 Chromium，不使用 jsdom。

## 测量内容

`packages/ui/src/components/virtual-list/virtual-list.performance.browser.test.ts`
以 1,000、10,000 与 100,000 行挂载 `VirtualList`。每个规模执行五次独立挂载，
并在全量数据上执行三十次程序化滚动跳转。行视口高度为 480 px，行高为 30 px。

`packages/ui/src/test/interactions.performance.browser.test.ts` 覆盖常见交互：
240 次键盘驱动的输入更新、60 次键盘 resize、80 次键盘拖拽、20 次 Popover
打开/关闭生命周期以及 80 次主题切换。它记录各场景 p50/p95 延迟与事件监听器
泄漏，交互 p95 上限为 150 ms，浮层生命周期 p95 上限为 500 ms。

报告记录：

- 挂载与滚动延迟的 p50/p95；
- 每次滚动跳转的行渲染调用次数与实时 DOM 行数峰值；
- 相对动画帧间隔中位数的掉帧比例；
- 浏览器支持 `longtask` 时的长任务数量与最大耗时；
- 每个规模前后在 Chromium DevTools Protocol 中显式垃圾回收后采样的 JS 堆；
  差值包含预热与测试运行器分配，属于诊断数据而非单独的泄漏断言；
- 每次卸载后遗留在 `window`、`document` 或仍连接元素上的事件监听器。

组件节点已脱离文档时，其元素监听器不计为泄漏：卸载后该 DOM 子树不可达，会随
节点一起被回收。

## 回归预算

任一规模触发以下条件时 Chromium 测试失败：

- 挂载 p95 超过 500 ms 或滚动 p95 超过 100 ms；
- 实时 DOM 行数超过 160 或每次滚动渲染调用超过 160 次；
- 掉帧比例超过 0.5；
- 单个长任务超过 500 ms；
- 卸载后仍保留任何全局或已连接元素监听器。

这些上限刻意宽于实测基线，因为 CI 机器性能差异较大。带日期的 JSON 报告是实测
证据，预算则是可复现的回归规则。

## 证据与复现

- [2026-12-27 Chromium 虚拟列表报告](../evidence/performance/2026-12-27-chromium/virtual-list.json)
- [2026-12-27 Chromium 交互报告](../evidence/performance/2026-12-27-chromium/interactions.json)
- [2026-12-27 构建耗时报告](../evidence/performance/2026-12-27-darwin-arm64.json)
- [2026-12-27 三次重复测量汇总](../evidence/performance/2026-12-27-repeatability/summary.json)
- [2026-12-27 文档首屏报告](../evidence/performance/2026-12-27-docs-first-paint.json)

重复测量在同一台 Darwin arm64 主机上连续执行三次。三次结果中，最高交互 p95
为 17.1 ms，最高虚拟列表挂载 p95 为 19.4 ms，最高滚动 p95 为 2.6 ms，实时
DOM 行数峰值为 54，掉帧比例与长任务数量均为零。汇总文件链接全部六份原始报告，
便于核对波动，而不是只引用单次最佳样本。

文档生产产物还会在真实 Chromium 中通过未压缩本机 HTTP 服务加载。三次运行
引用四个入口资源，gzip 总量为 1,192.3 kB，FCP 与 LCP 的 p50 均为 164 ms。
JSON 记录每次样本、导航时序、资源传输与解码字节数；耗时属于特定环境观测值，
不设置跨机器通用门槛。

运行定向基准：

```bash
bun run --cwd packages/ui test:performance
```

默认报告写入 `packages/ui/coverage/performance/` 下的 `virtual-list.json` 与
`interactions.json`，这些文件被 Git 忽略。从仓库根目录写入带日期的证据文件：

```bash
PERFORMANCE_REPORT_DIR=docs/evidence/performance/2026-12-27-chromium \
  bun run --cwd packages/ui test:performance
```

`verify` 也会通过 `test:browser` 在 Chromium 执行此基准。Firefox 与 WebKit
跳过基准套件，因为堆与长任务观测并非跨浏览器可移植；其功能浏览器套件仍会运行。
构建耗时单独使用 `/usr/bin/time -p bun run build` 记录，不设置与机器无关的固定
比较门槛。
