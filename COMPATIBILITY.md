# Compatibility & Scope Fence (`COMPATIBILITY.md`)

> Grounded against the observable behaviour in the Recon Notes. Nothing unverified is claimed as live.

## 1. Compatibility Matrix

| Capability | Classification | Detail & Rationale |
|---|---|---|
| Base64url `wcfg` widget config (`{type, ...props, theme}`) | **Matches original** | Exact decoded schema from Recon Notes; round-trips cleanly between `/widgets/[slug]` and the Editor. |
| 5 Design Tokens (`accentColor`, `backgroundColor`, `textColor`, `headingFont`, `bodyFont`) | **Matches original** | Only styling surface exposed to AI, MCP, and global page theme. |
| 12 MCP Tools over Streamable HTTP + OAuth 2.1 + PKCE + DCR + `stl_` keys | **Matches original** | Exact tool names, 24h tokens, 120 calls/min connection limit, 30 sign-ins/min IP limit. |
| `update_story` restricted to `create_story` stories; no delete over MCP; no raw HTML | **Matches original** | Enforced in `AppStore.updateStory` and `validatePage`. |
| Editor-only widgets (`form`, `ai-spotlight`, `custom`, `shopify-buybox`, `shopify-product-grid`) blocked on MCP | **Matches original** | Tagged `mcpRenderable: false` in the single catalog. |
| Scroll-video canvas frame scrub vs raw `videoUrl` autoplay fallback | **Matches original** | Pre-extracted numbered frames paint to `<canvas>` via `drawImage`; raw `videoUrl` degrades to `<video autoplay muted loop playsinline>`. |
| Credits: 48–72 story, 20 hero video, 4 image, 25 depth parallax; Free = 50 one-time, 1 live story | **Matches original** | Enforced via immutable `credit_ledger` with reserve-then-settle. |
| WordPress `[scrollytelling]` shortcode (`200-4000` height, `inline|card`, oEmbed) + Shopify billing channel | **Matches original** | Implemented in `integrations/wordpress-scrollytelling/scrollytelling.php`, `/oembed`, and `BillingChannel`. |
| Deterministic SSR string rendering + computed widget counts | **Deliberately better** | Eliminates the 25 vs 33 vs "35+" marketing count drift by computing `PUBLIC_WIDGET_COUNT` and `MCP_WIDGET_COUNT` from `WIDGET_DEFINITIONS`. |
| `.zip` export scroll-video honesty | **Deliberately better** | Explains the >25 MB frame-pack trade-off in the UI/README and defaults to poster fallback unless `includeFrames=true` is explicitly chosen. |
| WCAG contrast warnings on token combinations + accessible `<table>` on all 11 charts | **Deliberately better** | Warns without blocking when user-chosen accent/background pairs fall below contrast thresholds. |
| WebGL / 3D / custom shaders / freeform Figma-like pixel canvas | **Deliberately out of scope** | Confirmed absent in original; would break deterministic SSR and 15 KB / 40 KB payload budgets. |
| Analytics dashboard | **Deliberately out of scope (behind flag)** | No public evidence in original; gated behind `FEATURE_ANALYTICS=false` and excluded from pricing claims. |
| Automated Shorthand project import | **Deliberately out of scope** | URL re-ingest extracts text/images cleanly (`sourceUrl`), never proprietary Shorthand JSON. |

---

## 2. Three-Sprint Roadmap (First 10 Minutes First)

- **Sprint 1 (Time-to-Wow)**: Instant no-login 20-second sample generator on `/` + 33+ public widgets in `/widgets/[slug]` + public template previews.
- **Sprint 2 (Editor Trust)**: Full schema-driven inspector, 720px WordPress iframe preview inside the editor, command-pattern undo/redo, and named checkpoints.
- **Sprint 3 (Distribution & Teams)**: WordPress plugin distribution, Shopify App Invoice sync, OAuth 2.1 MCP connections UI, and team review/approval workflow.
