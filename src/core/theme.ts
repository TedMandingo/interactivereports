import type { DesignTokens, WidgetInstance } from './types.ts';

export const DEFAULT_DESIGN_TOKENS: DesignTokens = {
  accentColor: '#6366f1',
  backgroundColor: '#0b0b10',
  textColor: '#ffffff',
  headingFont: 'Space Grotesk',
  bodyFont: 'Inter',
};

export const LIGHT_DESIGN_TOKENS: DesignTokens = {
  accentColor: '#4f46e5',
  backgroundColor: '#f8fafc',
  textColor: '#0f172a',
  headingFont: 'Instrument Serif',
  bodyFont: 'Inter',
};

export const SUPPORTED_FONTS = [
  'Inter',
  'Space Grotesk',
  'Instrument Serif',
  'Newsreader',
  'JetBrains Mono',
] as const;

export const FONT_STACKS: Record<string, string> = {
  Inter: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'Space Grotesk': "'Space Grotesk', system-ui, -apple-system, sans-serif",
  'Instrument Serif': "'Instrument Serif', Georgia, 'Times New Roman', serif",
  Newsreader: "'Newsreader', Georgia, 'Times New Roman', serif",
  'JetBrains Mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function normalizeHexColor(value: string, fallback: string): string {
  if (!isValidHexColor(value)) return fallback;
  const raw = value.trim().toLowerCase();
  if (raw.length === 4) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return raw;
}

/**
 * 3-tier Theme Cascade:
 *   1. Global page DesignTokens (lowest precedence)
 *   2. Section / WidgetInstance `theme` override
 *   3. Explicit widget prop overrides (e.g. `props.accentColor` if provided & allowed)
 *
 * Hardcoded widget palettes are prevented because widgets MUST read CSS variables
 * `--sc-accent`, `--sc-bg`, `--sc-text`, `--sc-surface`, `--sc-muted`, `--sc-border`,
 * `--sc-heading-font`, `--sc-body-font` emitted from the resolved cascade.
 */
export function resolveThemeCascade(
  pageDesign: DesignTokens,
  widget?: Pick<WidgetInstance, 'theme' | 'props'>,
): DesignTokens & { surfaceColor: string; mutedTextColor: string; borderColor: string; isDark: boolean } {
  const widgetTheme = widget?.theme ?? {};
  const propTheme = (widget?.props?.theme as Partial<DesignTokens> | undefined) ?? {};

  const accentColor = normalizeHexColor(
    String(propTheme.accentColor ?? widgetTheme.accentColor ?? pageDesign.accentColor),
    DEFAULT_DESIGN_TOKENS.accentColor,
  );
  const backgroundColor = normalizeHexColor(
    String(propTheme.backgroundColor ?? widgetTheme.backgroundColor ?? pageDesign.backgroundColor),
    DEFAULT_DESIGN_TOKENS.backgroundColor,
  );
  const textColor = normalizeHexColor(
    String(propTheme.textColor ?? widgetTheme.textColor ?? pageDesign.textColor),
    DEFAULT_DESIGN_TOKENS.textColor,
  );
  const headingFont = String(
    propTheme.headingFont ?? widgetTheme.headingFont ?? pageDesign.headingFont ?? DEFAULT_DESIGN_TOKENS.headingFont,
  );
  const bodyFont = String(
    propTheme.bodyFont ?? widgetTheme.bodyFont ?? pageDesign.bodyFont ?? DEFAULT_DESIGN_TOKENS.bodyFont,
  );

  const bgLum = relativeLuminance(backgroundColor);
  const isDark = bgLum < 0.35;

  return {
    accentColor,
    backgroundColor,
    textColor,
    headingFont,
    bodyFont,
    isDark,
    surfaceColor: mixHex(backgroundColor, textColor, isDark ? 0.08 : 0.04),
    mutedTextColor: mixHex(textColor, backgroundColor, 0.34),
    borderColor: mixHex(textColor, backgroundColor, isDark ? 0.82 : 0.86),
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHexColor(hex, '#000000').slice(1);
  return [
    parseInt(norm.slice(0, 2), 16),
    parseInt(norm.slice(2, 4), 16),
    parseInt(norm.slice(4, 6), 16),
  ];
}

export function mixHex(a: string, b: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const bl = Math.round(b1 * (1 - w) + b2 * w);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function checkTokenContrast(tokens: DesignTokens): {
  textOnBgRatio: number;
  accentOnBgRatio: number;
  warnings: string[];
} {
  const textOnBgRatio = contrastRatio(tokens.textColor, tokens.backgroundColor);
  const accentOnBgRatio = contrastRatio(tokens.accentColor, tokens.backgroundColor);
  const warnings: string[] = [];
  if (textOnBgRatio < 4.5) {
    warnings.push(
      `Text vs background contrast is ${textOnBgRatio}:1 (below WCAG AA 4.5:1). Consider adjusting text or background color.`,
    );
  }
  if (accentOnBgRatio < 3.0) {
    warnings.push(
      `Accent vs background contrast is ${accentOnBgRatio}:1 (below 3.0:1 for large UI elements/buttons).`,
    );
  }
  return { textOnBgRatio, accentOnBgRatio, warnings };
}
