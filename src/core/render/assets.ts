import { createHash } from 'node:crypto';
import type { DesignTokens } from '../types.ts';
import { FONT_STACKS } from '../theme.ts';

/**
 * Deterministic canonical JSON stringify (sorted keys at every depth)
 * so hashing props produces identical scope tokens across runs.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalJson(v)).join(',')}]`;
  }
  const keys = Object.keys(value as Record<string, unknown>).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`)
    .join(',')}}`;
}

export function deterministicHash(input: unknown, length = 10): string {
  return createHash('sha256').update(canonicalJson(input)).digest('hex').slice(0, length);
}

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAttr(str: unknown): string {
  return escapeHtml(str);
}

/**
 * Shared Type Ramp CSS ensuring all 33+5 widgets honor `headingFont` and `bodyFont`
 * tokens and adapt cleanly to both light and dark backgrounds.
 */
export function buildTypeRampCss(tokens: DesignTokens): string {
  const hStack = FONT_STACKS[tokens.headingFont] ?? FONT_STACKS['Space Grotesk'];
  const bStack = FONT_STACKS[tokens.bodyFont] ?? FONT_STACKS.Inter;
  return `
:root {
  --sc-heading-font: ${hStack};
  --sc-body-font: ${bStack};
  --sc-step-display: clamp(2rem, 5vw, 3.75rem);
  --sc-step-h2: clamp(1.5rem, 3.2vw, 2.5rem);
  --sc-step-h3: clamp(1.125rem, 2vw, 1.5rem);
  --sc-step-body: clamp(0.95rem, 1.2vw, 1.125rem);
  --sc-step-small: 0.85rem;
}
`;
}

/**
 * Deterministic procedural SVG generator for sample assets and `inlineImages: true`
 * data URIs (targeted at 15–40 KB deterministic payload for sandboxed MCP previews).
 */
export function buildDeterministicInlineImageUri(
  sourceUrl: string,
  accent = '#6366f1',
  bg = '#0b0b10',
  label = 'Visual Asset',
): string {
  if (sourceUrl.startsWith('data:')) {
    return sourceUrl;
  }
  const seed = deterministicHash({ sourceUrl, accent, bg, label }, 12);
  // Generate deterministic geometric pattern (~19 KB) so inlineImages meets the 15-40 KB sandboxed spec
  const circles: string[] = [];
  for (let i = 0; i < 200; i++) {
    const h = parseInt(deterministicHash({ seed, i }, 4), 16);
    const cx = (h % 1120) + 40;
    const cy = ((h >> 4) % 640) + 40;
    const r = ((h >> 8) % 52) + 8;
    const opacity = (((h >> 2) % 35) / 100 + 0.04).toFixed(2);
    circles.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 3 === 0 ? accent : '#ffffff'}" fill-opacity="${opacity}"/>`,
    );
  }
  const safeLabel = escapeHtml(label.slice(0, 48));
  const safeSrc = escapeHtml(sourceUrl.slice(0, 64));
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">`,
    `<defs><linearGradient id="g-${seed}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="${accent}" stop-opacity="0.35"/>`,
    `</linearGradient></defs>`,
    `<rect width="1200" height="720" fill="${bg}"/>`,
    `<rect width="1200" height="720" fill="url(#g-${seed})"/>`,
    circles.join(''),
    `<rect x="48" y="560" width="1104" height="112" rx="16" fill="#000000" fill-opacity="0.48" stroke="${accent}" stroke-opacity="0.5"/>`,
    `<text x="80" y="612" font-family="system-ui, sans-serif" font-size="32" font-weight="700" fill="#ffffff">${safeLabel}</text>`,
    `<text x="80" y="648" font-family="monospace" font-size="16" fill="#cbd5e1">${safeSrc} · inline-${seed}</text>`,
    `</svg>`,
  ].join('');
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

export function resolveMediaSrc(
  url: unknown,
  opts: { inlineImages?: boolean; assetMap?: Record<string, string>; accent?: string; bg?: string; label?: string },
): string {
  const raw = typeof url === 'string' && url.trim() ? url.trim() : 'https://images.scrollcraft.local/sample-1.svg';
  if (opts.assetMap && opts.assetMap[raw]) {
    return opts.assetMap[raw];
  }
  if (opts.inlineImages) {
    return buildDeterministicInlineImageUri(raw, opts.accent, opts.bg, opts.label);
  }
  // Map local virtual CDN sample URLs to local server path if rendered directly in web app
  if (raw.startsWith('https://images.scrollcraft.local/')) {
    return `/app-assets/samples/${raw.slice('https://images.scrollcraft.local/'.length)}`;
  }
  if (raw.startsWith('https://cdn.scrollcraft.local/app-assets/')) {
    return `/app-assets/${raw.slice('https://cdn.scrollcraft.local/app-assets/'.length)}`;
  }
  return raw;
}

/**
 * Generates one deterministic rocket launch SVG frame for the 230-frame default sequence.
 */
export function buildRocketFrameSvg(frameIndex: number, totalFrames = 230, accent = '#6366f1', bg = '#0b0b10'): string {
  const t = Math.max(0, Math.min(1, frameIndex / Math.max(1, totalFrames - 1)));
  const rocketY = Math.round(540 - t * 440);
  const flameH = Math.round(32 + Math.sin(frameIndex * 0.6) * 14 + t * 50);
  const altKm = (t * 142.8).toFixed(1);
  const velKmh = Math.round(t * 28400);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="${(0.28 - t * 0.2).toFixed(2)}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="720" fill="url(#sky)"/>
  <g fill="#ffffff" fill-opacity="0.55">
    <circle cx="140" cy="${120 + (frameIndex % 20)}" r="2"/>
    <circle cx="380" cy="${90 + (frameIndex % 15)}" r="1.5"/>
    <circle cx="880" cy="${150 + (frameIndex % 25)}" r="2"/>
    <circle cx="1040" cy="${80 + (frameIndex % 18)}" r="1.8"/>
  </g>
  <rect x="0" y="${620 + Math.round(t * 120)}" width="1200" height="120" fill="#1e293b"/>
  <g transform="translate(600, ${rocketY})">
    <polygon points="-14,48 14,48 0,${48 + flameH}" fill="#f97316"/>
    <polygon points="-7,48 7,48 0,${48 + Math.round(flameH * 0.6)}" fill="#fde047"/>
    <path d="M-18,48 L-18,-36 C-18,-62 0,-84 0,-84 C0,-84 18,-62 18,-36 L18,48 Z" fill="#f8fafc"/>
    <path d="M-18,22 L-34,50 L-18,46 Z" fill="${accent}"/>
    <path d="M18,22 L34,50 L18,46 Z" fill="${accent}"/>
    <circle cx="0" cy="-18" r="7" fill="${accent}"/>
  </g>
  <text x="48" y="64" font-family="monospace" font-size="18" fill="#cbd5e1">FRAME ${String(frameIndex + 1).padStart(3, '0')}/${totalFrames} · ALT ${altKm} KM · VEL ${velKmh} KM/H</text>
</svg>`;
}
