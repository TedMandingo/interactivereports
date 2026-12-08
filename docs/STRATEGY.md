# Differentiation Strategy Memo (`STRATEGY.md`)

## Core Diagnosis
The incumbent's real moat is **not** decorative scroll animation—it is:
1. **The editable Scene Plan** (AI proposes structure, human stays in control before credits burn).
2. **One Schema, Six Consumers** (Playground, Editor, Story Render, Embeds, `.zip`, MCP).
3. **Free interactive widgets** as top-of-funnel acquisition.

Its biggest weaknesses are **trust, speed-to-first-sight, and team workflows**:
- Hard sign-in wall on `/app` before a visitor sees their own story.
- No team approval / comment flow before publishing to a custom domain.
- Static snapshots only—charts go stale the day after an annual report ships.

---

## Three Strategic Bets (Out-Design on Control, Trust & Speed)

### Bet 1 — Instant 20-Second "Describe -> Inspect Plan -> Live Preview" Before Signup
- **User it wins**: Solo founders, journalists, and marketers evaluating the tool in under 2 minutes.
- **Smallest shippable version**: Run Stage 1 (Ingest) + Stage 2 (Editable Scene Plan) + a 3-section preview render *without* login or credit spend; gate full build/publish/export at signup.
- **Metric**: Visitor -> Editor activation rate (target: 2.5x lift over hard sign-in wall).
- **Cut to pay for it**: Cut bespoke onboarding tours and static marketing explainer videos.

### Bet 2 — Real Team Review (Comments, Section Locks & Publish Approvals)
- **User it wins**: Agencies, newsrooms, and comms teams that currently pass screenshots over Slack.
- **Smallest shippable version**: Section-level `locked` flag + review status (`draft -> in_review -> approved`) + shareable `?review=1` read-only link with pin comments.
- **Metric**: Pro team seat expansion and weekly active multi-user workspaces.
- **Cut to pay for it**: Cut complex role-permission matrices (stick to Owner / Editor / Viewer + Publish Approval).

### Bet 3 — Live Data Content API for the 11 Charts
- **User it wins**: Data journalists, SaaS marketing teams, and nonprofits publishing recurring impact dashboards.
- **Smallest shippable version**: Optional `dataSourceUrl` (CSV / JSON / Google Sheet published CSV) on chart widgets with scheduled snapshot refresh + deterministic fallback to embedded data.
- **Metric**: 90-day retention of Pro workspaces with >= 1 published data story.
- **Cut to pay for it**: Cut custom SQL connectors and BI tool plugins.
