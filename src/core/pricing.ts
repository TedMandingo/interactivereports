import type { BillingInterval, PlanId } from './types.ts';

export type PlanSpec = {
  id: PlanId;
  name: string;
  monthlyPriceUsd: number;
  yearlyPricePerMonthUsd: number;
  creditsPerMonth: number;
  oneTimeCredits?: number;
  maxPublishedStories: number | null; // null = unlimited
  customDomain: boolean;
  watermarkRemoved: boolean;
  zipExport: boolean;
  teamWorkspace: boolean;
};

export const PRICING_PLANS: Record<PlanId, PlanSpec> = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyPriceUsd: 0,
    yearlyPricePerMonthUsd: 0,
    creditsPerMonth: 0,
    oneTimeCredits: 50,
    maxPublishedStories: 1,
    customDomain: false,
    watermarkRemoved: false,
    zipExport: false,
    teamWorkspace: false,
  },
  pro_250: {
    id: 'pro_250',
    name: 'Pro 250',
    monthlyPriceUsd: 12,
    yearlyPricePerMonthUsd: 10,
    creditsPerMonth: 250,
    maxPublishedStories: null,
    customDomain: true,
    watermarkRemoved: true,
    zipExport: true,
    teamWorkspace: true,
  },
  pro_1000: {
    id: 'pro_1000',
    name: 'Pro 1,000',
    monthlyPriceUsd: 29,
    yearlyPricePerMonthUsd: 24,
    creditsPerMonth: 1000,
    maxPublishedStories: null,
    customDomain: true,
    watermarkRemoved: true,
    zipExport: true,
    teamWorkspace: true,
  },
  pro_3000: {
    id: 'pro_3000',
    name: 'Pro 3,000',
    monthlyPriceUsd: 59,
    yearlyPricePerMonthUsd: 49,
    creditsPerMonth: 3000,
    maxPublishedStories: null,
    customDomain: true,
    watermarkRemoved: true,
    zipExport: true,
    teamWorkspace: true,
  },
};

/**
 * Exact credit costs from Recon Notes:
 *   - Story generation: 48–72 credits (depends on image/section count; max 72 reserved upfront)
 *   - Hero video: 20 credits
 *   - Image: 4 credits
 *   - Depth Parallax scene: 25 credits
 *   - AI rewrite / spotlight: 4 credits
 *   - Manual editing, playground, widget HTML export, render_widget, render_story: ALWAYS 0 credits
 */
export const CREDIT_COSTS = {
  storyGenerationMin: 48,
  storyGenerationMax: 72,
  heroVideo: 20,
  image: 4,
  depthParallaxScene: 25,
  aiRewrite: 4,
  aiSpotlight: 4,
  manualEdit: 0,
} as const;

export function getPlanPriceDisplay(planId: PlanId, interval: BillingInterval): number {
  const plan = PRICING_PLANS[planId];
  return interval === 'yearly' ? plan.yearlyPricePerMonthUsd : plan.monthlyPriceUsd;
}

export const COMPETITOR_MATRIX = [
  {
    slug: 'shorthand',
    name: 'Shorthand',
    tagline: 'Enterprise visual storytelling studio vs self-serve AI scene planning',
    rows: [
      { feature: 'AI editable scene plan before build', us: 'Included', them: 'No' },
      { feature: 'Self-serve starting price', us: '$10/mo (billed yearly)', them: 'Custom enterprise quote' },
      { feature: 'Free interactive widget library', us: 'Yes (HTML + MCP)', them: 'No' },
      { feature: 'URL import & rebuild', us: 'Yes (re-ingests copy & images)', them: 'Manual' },
      { feature: 'MCP server for coding agents', us: '12 tools + OAuth 2.1', them: 'No' },
    ],
  },
  {
    slug: 'ceros',
    name: 'Ceros',
    tagline: 'Structured scroll storytelling vs freeform pixel studio',
    rows: [
      { feature: 'Mobile responsiveness out of the box', us: 'Automatic', them: 'Separate layout breakpoints' },
      { feature: 'Time to first draft', us: '3-5 min AI pipeline', them: 'Days of manual design' },
      { feature: 'Manual edits cost', us: 'Always free', them: 'Seat-based license' },
      { feature: 'WordPress shortcode + oEmbed', us: 'Official plugin', them: 'Manual embed script' },
    ],
  },
  {
    slug: 'vev',
    name: 'Vev',
    tagline: 'Guided scrollytelling sections vs general visual canvas',
    rows: [
      { feature: 'Scroll-scrubbed frame engine', us: 'Built-in canvas frames', them: 'Custom setup' },
      { feature: 'Editable AI storyboard', us: 'Included', them: 'No' },
      { feature: 'Deterministic widget schema', us: 'Yes (wcfg + MCP)', them: 'No' },
      { feature: 'Accessible chart tables', us: 'Automatic on all 11 charts', them: 'Manual' },
    ],
  },
] as const;
