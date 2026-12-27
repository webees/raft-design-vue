# ADR 0007: Keep the component library scoped to interaction and presentation

**English** | [简体中文](../../zh/adr/0007-library-scope.md)

- Status: accepted
- Date: 2026-12-27

## Context

Raft Design Vue is a Vue 3 port of an upstream design system and ships as a
component library. Vue application technologies such as vue-i18n, Pinia,
pinia-plugin-persistedstate, Vant and Axios are often proposed for reuse. The
published package currently depends at runtime only on Vue (peer), Reka UI,
tailwind-variants, tailwind-merge, clsx and lucide-vue-next.

## Decision

- Do not bundle an application framework layer in the component package.
  Specifically, do not add vue-i18n, Pinia, pinia-plugin-persistedstate, Vant
  or Axios as production dependencies.
- Component state stays local or controlled through `modelValue` /
  `update:modelValue`; consumers can back that state with Pinia or a persisted
  store without the library knowing.
- Messages remain plain strings or message objects so consumers can inject
  vue-i18n translations. The documentation site stays static bilingual
  content.
- Components wrap Reka UI primitives and Raft recipes. Vant is a separate UI
  kit with its own visual language and would duplicate interaction behavior.
- The package performs no HTTP requests; consumers choose `fetch` or Axios in
  their own application.
- Use unplugin-auto-import for Vue APIs in the library, docs and tests. Use
  component auto-import only in the docs app; library source keeps explicit
  component imports so its public surface stays statically analyzable and
  consumers receive no implicit component resolver.
- Vue 3.5 APIs are adopted when they preserve upstream behavior. Reactive
  props destructure is used in SFCs. `defineModel` is not a blanket rule
  because controlled wrappers (for example Checkbox with `readOnly`) must
  keep exact `modelValue` / `update:modelValue` semantics and declaration
  types. `useTemplateRef` and `defineSlots` are preferred when they remove
  boilerplate without changing that surface.

## Consequences

- Consumers keep full control of i18n, state, persistence and HTTP wiring; the
  package stays small and has no side effects other than CSS.
- Revisit this decision only if a component needs a capability that cannot be
  expressed through props, slots and events, or if an application technology
  proves a measurable benefit for the library itself.
- Evaluate new technologies in the docs app or a standalone example first.
  Adding a runtime dependency requires a new ADR and a Changeset.
