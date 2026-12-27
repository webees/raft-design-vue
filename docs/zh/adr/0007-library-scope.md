# ADR 0007：将组件库限定在交互与呈现层

[English](../../en/adr/0007-library-scope.md) | **简体中文**

- 状态：已接受
- 日期：2026-12-27

## 背景

Raft Design Vue 是上游设计系统的 Vue 3 移植版，以组件库形式发布。Vue 应用
技术（vue-i18n、Pinia、pinia-plugin-persistedstate、Vant、Axios）常被提议
纳入复用。当前发布包的运行时依赖只有 Vue（peer）、Reka UI、
tailwind-variants、tailwind-merge、clsx 与 lucide-vue-next。

## 决策

- 组件包不捆绑应用框架层。具体而言，不把 vue-i18n、Pinia、
  pinia-plugin-persistedstate、Vant 或 Axios 加入生产依赖。
- 组件状态保持局部或通过 `modelValue` / `update:modelValue` 受控；消费方
  可以用 Pinia 或持久化存储承接这些状态，组件库无需感知。
- 文案保持普通字符串或消息对象，消费方可以注入 vue-i18n 翻译。文档站点
  保持静态中英文内容。
- 组件基于 Reka UI 原语与 Raft recipe 封装。Vant 是拥有独立视觉语言的
  另一套 UI 库，引入会重复交互行为。
- 组件包不发起 HTTP 请求；消费方在自身应用中选择 `fetch` 或 Axios。
- 在组件库、文档与测试中用 unplugin-auto-import 自动导入 Vue API；组件
  自动导入只用于文档应用。库源码保持显式组件导入，使公开接口可静态
  分析，消费方也不会得到隐式组件解析器。
- 只有在保持上游行为一致时才采用 Vue 3.5 API。SFC 使用响应式 props 解构。
  `defineModel` 不作为统一规则：受控封装（例如带 `readOnly` 的 Checkbox）
  必须保持精确的 `modelValue` / `update:modelValue` 语义与声明类型。
  `useTemplateRef` 与 `defineSlots` 在能消除样板且不改变公开接口时优先使用。

## 影响

- 消费方完全掌控 i18n、状态、持久化与 HTTP 接线；组件包保持精简，除 CSS
  外没有副作用。
- 只有组件需要 props、slots 与 events 无法表达的能力，或某应用技术对
  组件库本身有可量化收益时才重新评估本决策。
- 新技术先在文档应用或独立示例中评估；新增运行时依赖需要新的 ADR 与
  Changeset。
