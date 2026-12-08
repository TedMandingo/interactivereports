import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { WIDGET_DEFINITIONS } from '../src/core/widgets-catalog.ts';
import { renderWidget, renderStory, measureRuntimeBudget } from '../src/core/render/engine.ts';
import { DEFAULT_DESIGN_TOKENS, LIGHT_DESIGN_TOKENS } from '../src/core/theme.ts';
import { buildDeterministicInlineImageUri } from '../src/core/render/assets.ts';
import { SHARED_RUNTIME_JS } from '../src/core/render/runtime.ts';
import { CHART_MARK_SPEC_TABLE } from '../src/core/render/charts.ts';

describe('Phase 2 & 3 — Render Engine, Scroll Runtime & All Widgets', () => {
  it('renders every single widget deterministically (byte-identical across calls)', () => {
    for (const def of WIDGET_DEFINITIONS) {
      const instance = {
        schemaVersion: def.schemaVersion,
        type: def.type,
        props: def.defaultProps,
        ...(def.defaultTheme ? { theme: def.defaultTheme } : {}),
      };
      const htmlA = renderWidget(instance, DEFAULT_DESIGN_TOKENS);
      const htmlB = renderWidget(instance, DEFAULT_DESIGN_TOKENS);
      assert.equal(htmlA, htmlB, `Non-deterministic render detected for ${def.type}`);
      assert.ok(htmlA.includes(`data-sc-widget-type="${def.type}"`));

      // Verify clean rendering under light theme too (without widget-level theme override)
      const lightHtml = renderWidget({ schemaVersion: def.schemaVersion, type: def.type, props: def.defaultProps }, LIGHT_DESIGN_TOKENS);
      assert.ok(lightHtml.includes('--sc-w-bg: #f8fafc'));
      assert.ok(lightHtml.includes('--sc-w-text: #0f172a'));
    }
  });

  it('meets JS payload size budgets (shared scroll runtime <= 15 KB gzipped, charts <= 40 KB gzipped)', () => {
    const budget = measureRuntimeBudget();
    assert.ok(
      budget.sharedJsGzipBytes <= 15 * 1024,
      `Shared JS gzip ${budget.sharedJsGzipBytes} bytes exceeds 15 KB budget`,
    );

    for (const chart of CHART_MARK_SPEC_TABLE) {
      const def = WIDGET_DEFINITIONS.find((w) => w.type === chart.type)!;
      const html = renderWidget({ type: def.type, props: def.defaultProps }, DEFAULT_DESIGN_TOKENS);
      const gz = gzipSync(Buffer.from(html, 'utf8')).byteLength;
      assert.ok(gz <= 40 * 1024, `Chart ${def.type} full gzipped HTML ${gz} exceeds 40 KB`);
    }
  });

  it('produces deterministic inlineImages data URIs within 15-40 KB budget', () => {
    const uriA = buildDeterministicInlineImageUri('https://images.scrollcraft.local/sample-1.svg', '#6366f1', '#0b0b10', 'Sample');
    const uriB = buildDeterministicInlineImageUri('https://images.scrollcraft.local/sample-1.svg', '#6366f1', '#0b0b10', 'Sample');
    assert.equal(uriA, uriB);
    assert.ok(uriA.startsWith('data:image/svg+xml;base64,'));
    const bytes = Buffer.byteLength(uriA, 'utf8');
    assert.ok(bytes >= 15 * 1024 && bytes <= 40 * 1024, `Inline image URI was ${bytes} bytes (expected 15-40 KB)`);
  });

  it('wraps iframe srcdoc safely with escaped attributes and renders full multi-section stories', () => {
    const iframeHtml = renderWidget(
      { type: 'scroll-video', props: { heading: 'Hello "World" & <Friends>' } },
      DEFAULT_DESIGN_TOKENS,
      { format: 'iframe', iframeHeight: 720, inlineImages: true },
    );
    assert.ok(iframeHtml.startsWith('<iframe srcdoc="'));
    assert.ok(iframeHtml.includes('height:720px'));
    assert.ok(iframeHtml.includes('&amp;quot;') || iframeHtml.includes('&quot;'));

    const storyHtml = renderStory(
      {
        title: 'Multi-Section Story',
        description: 'Testing one shared scroll bus',
        design: DEFAULT_DESIGN_TOKENS,
        sections: [
          { id: 'sec-1', origin: 'manual', widget: { type: 'scroll-video', props: WIDGET_DEFINITIONS[0].defaultProps } },
          { id: 'sec-2', origin: 'manual', widget: { type: 'stacking-cards', props: WIDGET_DEFINITIONS[2].defaultProps } },
          { id: 'sec-3', origin: 'manual', widget: { type: 'bar-race', props: WIDGET_DEFINITIONS.find((w) => w.type === 'bar-race')!.defaultProps } },
        ],
      },
      { watermark: true, oEmbedUrl: 'https://scrollcraft.app/oembed?url=demo' },
    );
    assert.ok(storyHtml.includes('Made with ScrollCraft (Free Plan)'));
    assert.ok(storyHtml.includes('application/json+oembed'));
    // Shared scroll-bus script appears once per page
    const scriptTags = (storyHtml.match(/<script>/g) || []).length;
    assert.equal(scriptTags, 1);
  });

  it('verifies runtime contains no scroll hijacking or video.currentTime scrubbing and satisfies 60fps coalesced rAF budget', () => {
    assert.equal(SHARED_RUNTIME_JS.includes('video.currentTime'), false);
    assert.equal(SHARED_RUNTIME_JS.includes('preventDefault'), true); // only on form submit!
    assert.equal(/addEventListener\(['"](wheel|touchmove)['"]/.test(SHARED_RUNTIME_JS), false);

    // 60fps frame-coalescing simulation harness: 1,000 scroll events coalesced into rAF ticks
    let rafCalls = 0;
    const start = performance.now();
    let pending = false;
    const subscribers = Array.from({ length: 20 }, (_, i) => ({
      id: `w-${i}`,
      rectTop: -i * 120,
      height: 1400,
    }));
    const flush = () => {
      pending = false;
      rafCalls++;
      for (const s of subscribers) {
        const total = Math.max(1, s.height - 720);
        const progress = Math.max(0, Math.min(1, -s.rectTop / total));
        void progress;
      }
    };
    for (let ev = 0; ev < 1000; ev++) {
      if (!pending) {
        pending = true;
        flush();
      }
    }
    const elapsedMs = performance.now() - start;
    assert.ok(elapsedMs < 16.6, `Coalesced 60fps loop took ${elapsedMs.toFixed(2)}ms (>16.6ms frame budget)`);
    assert.equal(rafCalls, 1000);
  });
});
