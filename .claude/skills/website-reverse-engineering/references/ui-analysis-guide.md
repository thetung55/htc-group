# UI/UX Analysis Guide (Phase 07)

## 1. Sources of truth (most to least reliable)

1. Computed styles and CSS variables (`inspect-page.ts` → `extraction.styles`, `palette`, `cssVariables`,
   `mediaQueries`) → mark **exact**.
2. DOM measurements (element widths, container max-width) → **exact (measured)**.
3. Screenshots → **estimated**; say so explicitly.

Never present an estimated value as exact.

## 2. Design system inventory (`documentation/06-design-system.md`)

- Colors: brand, text, background, border, states (success/warning/error/info), with frequency and where used.
- Typography: families, scale (size/weight/line-height per heading level, body, small), font loading if seen.
- Spacing scale, container widths, grid columns and gutters.
- Border radius, borders, shadows, elevation.
- Breakpoints from media queries + observed layout changes per viewport.
- Iconography and imagery style (no copying of copyrighted assets; describe and propose replacements).
- Motion (transitions/animations) when observable.
- Accessibility observations: heading order, alt text coverage, focus visibility, contrast concerns, ARIA usage,
  keyboard reachability of menus/modals.

## 3. Components (`documentation/07-ui-components.md`)

One entry per component (use `templates/ui-component-template.md`): ID (`UI-001`), name, where used (page IDs),
anatomy, variants, states (default/hover/focus/active/disabled/loading/error/empty), behavior, responsive behavior,
accessibility notes, evidence, tokens used. Typical set: header, top nav, mega menu, mobile menu, breadcrumb, hero,
card, list, table, pagination, tabs, accordion, modal, toast, form controls, buttons, badges, footer.

## 4. Layout per page

Record section order, grid usage, sticky elements and what changes per viewport; link to page specs.

## 5. Legal note

Document the design so it can be re-implemented; do not reuse logos, trademarks, photos, illustrations or copy
without rights. Mark such assets as "replace in rebuild".
