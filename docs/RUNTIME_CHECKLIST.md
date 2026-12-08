# Scroll Runtime Audit Checklist ("Every State Change Needs an Inverse")

Run this checklist on every widget PR before merging:

1. **IntersectionObserver Step Symmetry**
   - [ ] Entering a step (`action: 'enter'`) updates `data-active="true"` and transitions `transform`/`opacity` only.
   - [ ] Scrolling back up (`action: 'exit'`, `direction: 'up'`) reverses the active stage item back to `stepIndex - 1` (never stranded at the last step).
2. **Scroll-Linked Progress Continuity**
   - [ ] Continuous reads (`getBoundingClientRect()`) occur ONLY inside the coalesced `requestAnimationFrame` callback (`window.__scSubscribeLinked`), never inside raw `scroll` handlers.
   - [ ] Scrubbed sequences (`scroll-video`) paint pre-extracted numbered frames onto `<canvas>` via `drawImage`; `video.currentTime` is NEVER mutated on scroll.
3. **No Scroll Hijacking**
   - [ ] Zero `wheel`, `mousewheel`, or `touchmove` `preventDefault()` listeners anywhere in widget code.
   - [ ] `Space`, `PageDown`, `PageUp`, and arrow keys scroll the document natively.
4. **Iframe & Touch Safety**
   - [ ] Pinned widgets use `.sc-runway` + `position: sticky` (`.sc-stage`), never `position: fixed`.
   - [ ] Verified inside a `720px` tall iframe (WordPress default height).
   - [ ] On touch devices, `IntersectionObserver` `rootMargin` uses pixels derived from `window.innerHeight`, not `vh` or `%`.
5. **Accessibility & Reduced Motion**
   - [ ] `prefers-reduced-motion: reduce` restyles the same DOM (sticky -> stacked, scrub -> key stills, reveal -> final state, parallax -> off).
   - [ ] Focus is never stolen on step entry; optional updates use a polite `aria-live="polite"` region.
   - [ ] All charts expose a semantic HTML `<table>` fallback and `role="img"` summary.
6. **Theme Isolation**
   - [ ] All colors/fonts reference scoped CSS custom properties (`--sc-w-accent`, `--sc-w-bg`, `--sc-w-text`, `--sc-w-surface`, `--sc-w-muted`, `--sc-w-border`, `--sc-w-heading-font`, `--sc-w-body-font`) — zero hardcoded `#111`/`#fff` backgrounds or text colors.
