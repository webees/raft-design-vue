# Accessibility

**English** | [简体中文](../zh/accessibility.md)

Raft Design Vue follows the [upstream accessibility specification](../../design/foundations/accessibility.md)
and the WAI-ARIA Authoring Practices where a component has one. This page
separates automated evidence from what has not been verified; it is not a
conformance or assistive-technology certification.

## Automated evidence

- `packages/ui/src/test/accessibility.browser.test.ts` runs axe-core (WCAG
  2.0–2.2 A/AA rule tags) on Chromium, Firefox and WebKit over Button, Field,
  Checkbox, Switch and Tabs, an open Dialog, DropdownMenu, Select listbox and
  Popover. The representative form and navigation sample is scanned in both
  light and dark mode, and compact Checkbox and Switch controls keep a 24px
  pointer target.
- `packages/ui/src/test/token-contrast.test.ts` computes WCAG contrast from
  `tokens.json` for light and dark mode: body and secondary text (including
  hints) stay at 4.5:1 on surfaces, soft tints and the HUD; status words stay
  at 4.5:1 on every layer; ink on sticker colors stays at 6.8:1.
- Browser behavior suites cover keyboard operation, focus order and return,
  Escape and Tab handling, RTL and pointer/touch geometry. CDP-only pointer
  and touch cases run on Chromium only; Firefox and WebKit skip those cases.
- `packages/ui/src/test/environment.browser.test.ts` checks logical horizontal
  overflow edges in a right-to-left Tabs scroller on Chromium, Firefox and
  WebKit, verifies that a long Banner stays contained at 200% zoom, and uses
  Chromium forced-colors emulation to assert a visible keyboard focus outline.
  It also asserts that Toast emits accessible `alert`/`status` live regions for
  foreground and background notifications. `ThemeProvider`'s `dir` prop drives
  Reka orientation as well as the document's layout direction.

## Known limits of automated scans

- Modal `role=menu` and `role=listbox` layers hide the rest of the app with
  `aria-hidden` and trap focus. `aria-modal` is not allowed on those roles, so
  axe reports `aria-hidden-focus` on the hidden app root. The suite asserts the
  modal layer is applied and focus is inside the popup, then scans the popup.
- axe-core and the token contrast test cover representative samples and
  documented color pairs, not every combination.

## Not verified in this cycle

- Manual screen-reader testing (VoiceOver, NVDA, JAWS).
- Real-device testing (iOS Safari, Android).
- Full forced-colors/high-contrast behavior, complete 200% zoom or 400% reflow
  coverage, and text-spacing overrides. The environment suite covers one
  keyboard-focus sample and one zoomed long-content sample.
- Full WCAG 2.2 AA conformance.

Report an accessibility issue with the browser, operating system and assistive
technology versions.
