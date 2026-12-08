import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  WIDGET_DEFINITIONS,
  PUBLIC_WIDGET_COUNT,
  MCP_WIDGET_COUNT,
  EDITOR_ONLY_WIDGET_COUNT,
  TOTAL_WIDGET_COUNT,
} from '../src/core/widgets-catalog.ts';
import {
  decodeWcfg,
  encodeWcfg,
  validatePage,
  validateWidgetInstance,
} from '../src/core/validation.ts';
import {
  checkTokenContrast,
  DEFAULT_DESIGN_TOKENS,
  resolveThemeCascade,
} from '../src/core/theme.ts';

describe('Phase 1 — Schema, Design Tokens & wcfg Round-Trip', () => {
  it('computes widget counts directly from the catalog', () => {
    assert.equal(TOTAL_WIDGET_COUNT, WIDGET_DEFINITIONS.length);
    assert.ok(PUBLIC_WIDGET_COUNT >= 33, 'At least 33 public widgets must be registered');
    assert.equal(EDITOR_ONLY_WIDGET_COUNT, 5, '5 editor-only widgets (form, ai-spotlight, custom, 2x shopify)');
    assert.equal(PUBLIC_WIDGET_COUNT + EDITOR_ONLY_WIDGET_COUNT, TOTAL_WIDGET_COUNT);
    assert.ok(MCP_WIDGET_COUNT <= PUBLIC_WIDGET_COUNT);
  });

  it('round-trips the verified Recon Notes scroll-video wcfg config with zero loss', () => {
    const reconConfig = {
      type: 'scroll-video',
      heading: 'Scroll to play, frame by frame',
      theme: { accent: '#6366f1', bg: '#0b0b10', text: '#ffffff' },
      framesPath: 'https://cdn.scrollcraft.local/app-assets/widgets/rocket-v2/frames/',
      framesCount: 230,
      framesExtension: 'jpg',
    };
    const encoded = Buffer.from(JSON.stringify(reconConfig), 'utf8').toString('base64url');
    const decoded = decodeWcfg(encoded);
    assert.equal(decoded.ok, true);
    if (!decoded.ok) return;

    assert.equal(decoded.value.type, 'scroll-video');
    assert.equal(decoded.value.props.heading, 'Scroll to play, frame by frame');
    assert.equal(decoded.value.props.framesCount, 230);
    assert.equal(decoded.value.props.framesExtension, 'jpg');
    assert.equal(decoded.value.props.framesPath, reconConfig.framesPath);
    assert.deepEqual(decoded.value.theme, {
      accentColor: '#6366f1',
      backgroundColor: '#0b0b10',
      textColor: '#ffffff',
    });

    const reEncoded = encodeWcfg(decoded.value);
    const decodedAgain = decodeWcfg(reEncoded);
    assert.equal(decodedAgain.ok, true);
    if (decodedAgain.ok) {
      assert.deepEqual(decodedAgain.value.props, decoded.value.props);
      assert.deepEqual(decodedAgain.value.theme, decoded.value.theme);
    }
  });

  it('validates every widget defaultProps against its own JSON schema', () => {
    for (const def of WIDGET_DEFINITIONS) {
      const res = validateWidgetInstance({
        schemaVersion: def.schemaVersion,
        type: def.type,
        props: def.defaultProps,
        ...(def.defaultTheme ? { theme: def.defaultTheme } : {}),
      });
      assert.equal(
        res.ok,
        true,
        `Default props failed validation for ${def.type}: ${!res.ok ? JSON.stringify(res.issues) : ''}`,
      );
    }
  });

  it('rejects raw HTML, unknown props, invalid URIs, and editor-only widgets on MCP path', () => {
    const badUri = validateWidgetInstance({
      type: 'scroll-points',
      props: {
        heading: 'Bad URI',
        imageUrl: 'javascript:alert(1)',
        points: [
          { label: 'A', body: 'B', xPercent: 10, yPercent: 20 },
          { label: 'C', body: 'D', xPercent: 50, yPercent: 60 },
        ],
      },
    });
    assert.equal(badUri.ok, false);

    const mcpForm = validateWidgetInstance(
      { type: 'form', props: { heading: 'Lead', submitLabel: 'Go' } },
      { mcpOnly: true },
    );
    assert.equal(mcpForm.ok, false);

    const rawPage = validatePage({
      title: 'Test',
      design: DEFAULT_DESIGN_TOKENS,
      sections: [
        {
          id: 's1',
          origin: 'manual',
          rawHtml: '<div>nope</div>',
          widget: { type: 'focus-text', props: { sentence: 'Hello world.' } },
        } as never,
      ],
    });
    assert.equal(rawPage.ok, false);
  });

  it('resolves 3-tier theme cascade and flags low-contrast pairs', () => {
    const resolved = resolveThemeCascade(DEFAULT_DESIGN_TOKENS, {
      theme: { accentColor: '#22c55e' },
      props: {},
    });
    assert.equal(resolved.accentColor, '#22c55e');
    assert.equal(resolved.backgroundColor, '#0b0b10');

    const badContrast = checkTokenContrast({
      ...DEFAULT_DESIGN_TOKENS,
      backgroundColor: '#111111',
      textColor: '#222222',
    });
    assert.ok(badContrast.warnings.length >= 1);
  });
});
