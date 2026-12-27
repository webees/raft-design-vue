---
"@webees/raft-design-vue": patch
---

Give menu scroll containers a `group` role so scrollable dropdown and context
menus expose only allowed menu children to assistive technology, and add an
axe-core browser suite that checks representative components and open overlay
surfaces (dialog, dropdown menu, select listbox, popover) for WCAG A/AA
violations plus the 24px pointer target of compact controls.
