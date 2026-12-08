# Prompt 00 — Architecture Recon & Build Plan

> Ground-truth reconstruction of **Scrollytelling.ai** (hereby brand-neutralised as **ScrollCraft** / `scrollcraft.app` in UI copy, while preserving exact protocol compatibility such as `wcfg`, `/mcp` tool contracts, WordPress shortcode `[scrollytelling]`, and `stl_` API key prefix).

---

## 1. C4-Style Context & Container Diagram

```mermaid
flowchart TB
  Reader["Reader / Crawler"]
  Creator["Story Creator (Browser)"]
  Agent["Coding Agent (Claude / Cursor / MCP Client)"]
  WPHost["WordPress / Shopify Storefront"]

  subgraph Platform["Scrollytelling Platform"]
    WebApp["Web App (React + Vite SPA)<br/>Editor, Playground, Dashboard, Marketing, 151 Templates"]
    API["Core HTTP API (Node 26 TypeScript)<br/>Auth, Stories, Billing/Ledger, Assets, Publish, oEmbed"]
    MCP["MCP Gateway (/mcp)<br/>Streamable HTTP JSON-RPC + OAuth 2.1 + PKCE + DCR"]
    GenWorker["Generation Worker & Queue<br/>4-Stage Pipeline: Ingest -> Plan -> Build -> Hero"]
    MediaPipe["Media & Frame Pipeline<br/>Video->Frames (WebP/JPG), Image Resize/Inline Data URIs"]
    RenderEngine["Deterministic Render Engine<br/>Shared Schema + Scroll Runtime + 33+ Widgets -> HTML"]
    PublishCDN["Static Snapshot Store & Edge/Subdomain Router<br/>&lt;slug&gt; subdomain, Custom Domains, .zip Export"]
    DB["SQLite / Relational Store (node:sqlite)<br/>Users, Workspaces, Ledger, Stories, Snapshots, Audit Log"]
  end

  Creator --> WebApp
  WebApp --> API
  WebApp --> RenderEngine
  Agent --> MCP
  MCP --> API
  MCP --> RenderEngine
  API --> DB
  API --> GenWorker
  GenWorker --> MediaPipe
  GenWorker --> RenderEngine
  GenWorker --> DB
  API --> PublishCDN
  Reader --> PublishCDN
  WPHost --> PublishCDN
  WPHost --> API
```

---

## 2. "One Schema, Six Consumers" Argument

Every interactive section in the system is represented by a single canonical object:

```ts
{
  schemaVersion: 1,
  type: WidgetType,
  props: Record<string, unknown>,
  theme?: Partial<DesignTokens>,
  origin: 'ai' | 'template' | 'manual' | 'mcp',
  mcpCreated?: boolean
}
```

Combined with page-level `DesignTokens` (`accentColor`, `backgroundColor`, `textColor`, `headingFont`, `bodyFont`), this single schema drives **all six consumers**:

1. **Public Widget Playground (`/widgets/[slug]?wcfg=...`)**: Decodes base64url JSON from `wcfg`, validates against the widget's JSON Schema, and calls `renderWidget(instance, tokens)`.
2. **Visual Editor**: Generates the right-hand inspector form directly from the exact same JSON Schema (`getWidgetSchema(type)`), validates edits on write, and renders the canvas via the shared render engine.
3. **Full Story Render (`renderStory`)**: Iterates `page.sections`, resolves the 3-tier theme cascade (`DesignTokens -> section.theme -> widget props`), and compiles all sections with one shared scroll-bus into a deterministic HTML document.
4. **Embeds (`iframe`, oEmbed, WordPress `[scrollytelling]`, Shopify App Block)**: Wraps the same rendered output in `inline` or `card` mode with a `720px` default iframe container.
5. **`.zip` Export**: Calls `renderStory` in offline-bundle mode, rewriting asset references to `./assets/...` (and handling the scroll-video frame-pack trade-off explicitly).
6. **MCP Server (`search_widgets`, `get_widget`, `render_widget`, `render_story`, `create_story`)**: Exposes the exact same JSON Schema in `get_widget` and executes the exact same `renderWidget`/`renderStory` functions.

### What breaks if any consumer forks the schema
- **Playground vs Editor fork**: Sharing a `?wcfg=` link into "Try & customize" drops props or fails validation in the editor.
- **Editor vs Render Engine fork**: WYSIWYG stops matching published output; "what you see in the 720px preview is what ships" becomes false.
- **MCP vs Editor fork**: An agent validates against `get_widget` schema, calls `create_story`, and the resulting draft either breaks in the visual editor or silently strips fields on `update_story`.
- **Render Engine vs `.zip` / Embed fork**: Pinned widgets work on the hosted subdomain but break inside a WordPress `720px` iframe or static `.zip` directory.

---

## 3. Recommended Stack & Justified Picks

| Layer | Pick | Justification |
|---|---|---|
| **Runtime & API** | **Node 26 native TypeScript** (`node:http`, `node:sqlite`, `node:crypto`, `node:zlib`) | Zero-overhead native TS execution, built-in ACID SQLite for the credit ledger and story state, zero external runtime dependencies for the core engine, MCP gateway, and tests. |
| **Frontend UI** | **React 19 + TypeScript + Vite** | Fast HMR, strong typing shared directly with `src/core` schemas, clean command-pattern document store (`useReducer` + undo/redo stack) for the editor canvas. |
| **Render Determinism** | **Pure SSR string templates** (no React SSR hydration in published stories) | Published stories contain pure semantic HTML + scoped CSS + a single shared ~6KB vanilla scroll-bus. Eliminates hydration mismatches, guarantees byte-identical output for identical inputs, and keeps narrative widgets well under the 15KB gzipped JS budget. |
| **Frame / Media Pipeline** | **Deterministic frame-manifest spec + SVG/Canvas procedural sample generator + `ffmpeg` adapter** | When `ffmpeg` is available on host, extracts up to 350 WebP frames (quality 90, max width 1200px). Includes a deterministic built-in 230-frame `.jpg`/SVG-data-URI rocket sample generator so the entire app and evals run out-of-the-box without external CDN dependencies. |
| **Background Jobs** | **SQLite-backed durable job queue** | Persists pipeline checkpoints (`queued -> ingesting -> planning -> building -> hero -> done | failed`) across restarts; supports `get_story(waitSeconds <= 50)` long-polling and idempotency keys. |
| **Auth & MCP OAuth 2.1** | **PBKDF2/scrypt + HMAC-SHA256 sessions + OAuth 2.1 PKCE + DCR + `stl_` bearer keys** | Self-contained, auditable, satisfies `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server` without external auth vendor lock-in. |

---

## 4. Five Riskiest Assumptions & Cheap Falsification Experiments

1. **720px WordPress Iframe Pinning**: *Assumption*: `position: sticky` inside a `720px` `<iframe srcdoc>` or nested scroll container works identically to full-viewport scroll. *Experiment*: Render `stacking-cards` inside a `720px`-tall iframe with surrounding host text; verify sticky top=0 and clean up-scroll reversal using programmatic scroll probes.
2. **Chart Payload Size Budget (<= 40KB gzipped)**: *Assumption*: All 11 interactive scroll-animated charts (including bar race and bubble timeline) can fit under 40KB gzipped without D3/Chart.js bloat. *Experiment*: Build one shared SVG/Canvas chart core with declarative scales + interpolation; measure gzipped byte size of `renderWidget` output for `bar-race` and `bubble-timeline`.
3. **MCP `render_widget` Inline Image Budget (15-40KB)**: *Assumption*: Sandboxed iframe previews block external URLs and require deterministic 15-40KB `data:` URIs. *Experiment*: Test deterministic image downscaling/compression pipeline on sample photos and verify `inlineImages: true` outputs remain between 15KB and 40KB and stay byte-identical across runs.
4. **3-5 Minute Resumable Generation UX & Credit Reserve/Settle**: *Assumption*: Splitting generation into inspectable `Plan` (editable) and `Build` (per-section checkpoints) avoids half-spent stranded credits on failure. *Experiment*: Inject a simulated failure at section 4 of 8 in the job runner and verify ledger reserve -> partial settle -> exact refund reconciliation.
5. **Over-fitting to Marketing Claims ("151 templates" & "Analytics")**: *Risk*: Marketing pages claim 151 templates across 30 categories and hint at engagement metrics, while `/pricing`, `/features`, `/tools` 404 and no analytics dashboard is evidenced. *Mitigation*: Data-drive the 30 categories x (1 flagship + 4 variants) + 1 extra flagship = 151 templates from one typed registry without duplicating HTML, and put analytics strictly behind a feature flag (`FEATURE_ANALYTICS=false` by default) excluded from pricing claims.

---

## 5. Eight-Phase Build Plan (Dependency-True)

- **Phase 1 (Prompts 00 + 01)**: Architecture plan, TypeScript data model, JSON Schema registry for all 33+5 widgets, theme cascade, and `scroll-video` round-trip validation.
- **Phase 2 (Prompts 02 + 03)**: Deterministic render engine (`renderWidget`, `renderStory`, scoped CSS, inline images, `iframe srcdoc`), shared scroll runtime (`IntersectionObserver`, `rAF` scrub canvas, direction-aware `enter`/`exit`, `?debug=1` overlay, `prefers-reduced-motion`).
- **Phase 3 (Prompts 04 + 05 + 06 + 10)**: Implement all 33 public + 5 editor-only widgets in batches (Video/Pinned 13, Gallery/Narrative 12, Charts 11 — note exact 33 public index + 5 editor-only reconciliation documented in `src/core/widgets/registry.ts`), plus the public `/widgets/[slug]` Playground with `wcfg` base64url state.
- **Phase 4 (Prompts 07 + 08)**: Visual Editor (outline, multi-width + 720px iframe preview, schema-driven inspector, tokens, command-pattern undo/redo, autosave/versions, inline editing, AI actions) and 4-stage AI Generation Pipeline (Ingest -> editable Scene Plan -> parallel Build -> Hero).
- **Phase 5 (Prompt 11)**: Publishing & Embeds (`<slug>` subdomain, custom domain DNS flow, static snapshot + SEO fallback, oEmbed endpoint, WordPress plugin PHP/JS package, Shopify app surface, `.zip` exporter with scroll-video size guard).
- **Phase 6 (Prompt 12)**: MCP Server at `/mcp` (Streamable HTTP JSON-RPC, OAuth 2.1 + PKCE + DCR, `stl_` keys, 120/30 rpm rate limiter, all 12 tools, 3 markdown resources, 3-step loop integration test).
- **Phase 7 (Prompts 09 + 13 + 14 + 18)**: Plans/Credits/Immutable Ledger, Auth/Workspaces/Settings/Audit Log, Marketing Site (`/`, `/templates`, `/tools/<cat>-maker`, `/vs/<competitor>` from `pricing.json`), and Differentiation Bets.
- **Phase 8 (Prompts 15 + 16 + 17)**: Accessibility & Performance hardening, Full Fidelity Eval Suite (`PARITY.md`), and Scope Fence (`COMPATIBILITY.md`).
