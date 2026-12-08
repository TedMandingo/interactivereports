import { gzipSync } from 'node:zlib';
import type { DesignTokens, Page, WidgetInstance } from '../types.ts';
import { DEFAULT_DESIGN_TOKENS, FONT_STACKS, resolveThemeCascade } from '../theme.ts';
import { validatePage, validateWidgetInstance } from '../validation.ts';
import { buildTypeRampCss, deterministicHash, escapeAttr, escapeHtml } from './assets.ts';
import { SHARED_RUNTIME_CSS, SHARED_RUNTIME_JS } from './runtime.ts';
import { renderVideoOrPinnedWidget, type RenderedWidgetFragment } from './widgets-video-pinned.ts';
import { renderGalleryOrNarrativeWidget } from './widgets-gallery-narrative.ts';
import { renderChartWidget } from './charts.ts';

export type RenderOptions = {
  format?: 'html' | 'iframe';
  iframeHeight?: number;
  inlineImages?: boolean;
  assetMap?: Record<string, string>;
  framesPathOverride?: string;
  storyId?: string;
  watermark?: boolean;
  canonicalUrl?: string;
  oEmbedUrl?: string;
};

function renderWidgetBody(
  instance: WidgetInstance,
  tokens: DesignTokens,
  sectionId: string,
  opts: RenderOptions,
): { scope: string; css: string; html: string } {
  const resolved = resolveThemeCascade(tokens, instance);
  const scope = `sc-w-${deterministicHash({ type: instance.type, props: instance.props, theme: resolved }, 8)}`;
  const ctx = {
    scope,
    widgetId: sectionId,
    accent: resolved.accentColor,
    bg: resolved.backgroundColor,
    text: resolved.textColor,
    inlineImages: opts.inlineImages,
    assetMap: opts.assetMap,
    framesPathOverride: opts.framesPathOverride,
    storyId: opts.storyId,
  };

  const frag: RenderedWidgetFragment | null =
    renderVideoOrPinnedWidget(instance.type, instance.props, ctx) ??
    renderGalleryOrNarrativeWidget(instance.type, instance.props, ctx) ??
    renderChartWidget(instance.type, instance.props, ctx);

  if (!frag) {
    throw new Error(`No renderer registered for widget type "${instance.type}"`);
  }

  const hStack = FONT_STACKS[resolved.headingFont] ?? FONT_STACKS['Space Grotesk'];
  const bStack = FONT_STACKS[resolved.bodyFont] ?? FONT_STACKS.Inter;
  const scopeVars = `
[data-sc-scope="${scope}"] {
  --sc-w-accent: ${resolved.accentColor};
  --sc-w-bg: ${resolved.backgroundColor};
  --sc-w-text: ${resolved.textColor};
  --sc-w-surface: ${resolved.surfaceColor};
  --sc-w-muted: ${resolved.mutedTextColor};
  --sc-w-border: ${resolved.borderColor};
  --sc-w-heading-font: ${hStack};
  --sc-w-body-font: ${bStack};
}`;

  const wrappedHtml = `<section id="${escapeAttr(sectionId)}" class="sc-widget" data-sc-scope="${scope}" data-sc-widget="${escapeAttr(sectionId)}" data-sc-widget-type="${escapeAttr(instance.type)}">
${frag.html}
</section>`;

  return {
    scope,
    css: `${scopeVars}\n${frag.css}`,
    html: wrappedHtml,
  };
}

export function wrapIframeSrcdoc(htmlDoc: string, height = 720, title = 'Interactive Widget'): string {
  const safeHeight = Math.max(200, Math.min(4000, Math.round(height)));
  return `<iframe srcdoc="${escapeAttr(htmlDoc)}" title="${escapeAttr(title)}" style="width:100%;height:${safeHeight}px;border:0;border-radius:12px;display:block;" loading="lazy" allow="fullscreen"></iframe>`;
}

/**
 * Renders a single widget into a deterministic, self-contained HTML5 document
 * (or an `<iframe srcdoc="...">` wrapper when `opts.format === 'iframe'`).
 */
export function renderWidget(
  rawInstance: WidgetInstance,
  tokens: DesignTokens = DEFAULT_DESIGN_TOKENS,
  opts: RenderOptions = {},
): string {
  const check = validateWidgetInstance(rawInstance, { mergeDefaults: true });
  if (!check.ok) {
    throw new Error(`Invalid widget props: ${check.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`);
  }
  const instance = check.value;
  const resolved = resolveThemeCascade(tokens, instance);
  const { css, html } = renderWidgetBody(instance, tokens, 'widget-0', opts);
  const title = String(instance.props.heading ?? instance.props.productTitle ?? instance.type);

  const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
${buildTypeRampCss(tokens)}
:root { --sc-accent: ${resolved.accentColor}; --sc-bg: ${resolved.backgroundColor}; --sc-text: ${resolved.textColor}; }
${SHARED_RUNTIME_CSS}
${css}
</style>
</head>
<body>
<a class="sc-skip-link" href="#widget-0">Skip to content</a>
<main id="main-content">
${html}
</main>
<script>${SHARED_RUNTIME_JS}</script>
</body>
</html>`;

  if (opts.format === 'iframe') {
    return wrapIframeSrcdoc(doc, opts.iframeHeight ?? 560, title);
  }
  return doc;
}

/**
 * Renders an entire multi-section story into a deterministic, self-contained HTML5 document.
 * Shares ONE CSS reset + type ramp + scroll-bus across all sections.
 */
export function renderStory(rawPage: Page, opts: RenderOptions = {}): string {
  const check = validatePage(rawPage, { mergeDefaults: true });
  if (!check.ok) {
    throw new Error(`Invalid page: ${check.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`);
  }
  const page = check.value;
  const visibleSections = page.sections.filter((s) => !s.hidden);
  const rendered = visibleSections.map((sec) =>
    renderWidgetBody(sec.widget, page.design, sec.id, opts),
  );

  const uniqueCss = Array.from(new Set(rendered.map((r) => r.css))).join('\n');
  const title = page.title;
  const desc = page.description || `${page.title} — interactive scroll story`;
  const resolved = resolveThemeCascade(page.design);

  const headerHtml = page.headerLogoUrl
    ? `<header style="padding:1rem 1.5rem;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${resolved.borderColor}">
        <img src="${escapeAttr(page.headerLogoUrl)}" alt="${escapeAttr(title)}" style="height:32px;width:auto" />
        <button type="button" onclick="document.body.classList.toggle('sc-static-mode')" style="background:none;border:1px solid ${resolved.borderColor};color:inherit;padding:0.35rem 0.75rem;border-radius:999px;cursor:pointer;font-size:0.8rem">Static Reading Mode</button>
      </header>`
    : `<div style="position:fixed;top:10px;right:12px;z-index:900">
        <button type="button" onclick="document.body.classList.toggle('sc-static-mode')" style="background:${resolved.surfaceColor};border:1px solid ${resolved.borderColor};color:inherit;padding:0.35rem 0.75rem;border-radius:999px;cursor:pointer;font-size:0.78rem">Static view</button>
      </div>`;

  const footerHtml = page.footerText || opts.watermark
    ? `<footer style="padding:2rem 1.5rem;border-top:1px solid ${resolved.borderColor};display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;font-size:0.88rem;color:${resolved.mutedTextColor}">
        <span>${escapeHtml(page.footerText || '')}</span>
        ${opts.watermark ? `<span>Made with ScrollCraft (Free Plan)</span>` : ''}
      </footer>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(desc)}" />
<meta property="og:title" content="${escapeAttr(title)}" />
<meta property="og:description" content="${escapeAttr(desc)}" />
<meta property="og:type" content="article" />
<meta name="twitter:card" content="summary_large_image" />
${opts.canonicalUrl ? `<link rel="canonical" href="${escapeAttr(opts.canonicalUrl)}" />` : ''}
${opts.oEmbedUrl ? `<link rel="alternate" type="application/json+oembed" href="${escapeAttr(opts.oEmbedUrl)}" title="${escapeAttr(title)}" />` : ''}
<style>
${buildTypeRampCss(page.design)}
:root { --sc-accent: ${resolved.accentColor}; --sc-bg: ${resolved.backgroundColor}; --sc-text: ${resolved.textColor}; }
${SHARED_RUNTIME_CSS}
${uniqueCss}
</style>
</head>
<body>
<a class="sc-skip-link" href="#story-main">Skip to content</a>
${headerHtml}
<main id="story-main">
${rendered.map((r) => r.html).join('\n')}
</main>
${footerHtml}
<noscript><div style="padding:1rem;border-top:1px solid ${resolved.borderColor}">JavaScript is disabled; reading in static accessible mode.</div></noscript>
<script>${SHARED_RUNTIME_JS}</script>
</body>
</html>`;
}

export function measureRuntimeBudget(): {
  sharedJsRawBytes: number;
  sharedJsGzipBytes: number;
  sharedCssGzipBytes: number;
} {
  return {
    sharedJsRawBytes: Buffer.byteLength(SHARED_RUNTIME_JS, 'utf8'),
    sharedJsGzipBytes: gzipSync(Buffer.from(SHARED_RUNTIME_JS, 'utf8')).byteLength,
    sharedCssGzipBytes: gzipSync(Buffer.from(SHARED_RUNTIME_CSS, 'utf8')).byteLength,
  };
}
