import type { Page, Template } from './types.ts';
import { DEFAULT_DESIGN_TOKENS, LIGHT_DESIGN_TOKENS } from './theme.ts';
import { WIDGET_MAP } from './widgets-catalog.ts';

export type TemplateCategoryMeta = {
  name: string;
  slug: string;
  defaultHero: 'scroll-video' | 'video-background';
  accent: string;
  dark: boolean;
  exampleFocus: string;
};

export const TEMPLATE_CATEGORIES: TemplateCategoryMeta[] = [
  { name: 'About Me', slug: 'about-me', defaultHero: 'video-background', accent: '#6366f1', dark: true, exampleFocus: 'Personal portfolio, career timeline, and selected work' },
  { name: 'About Us', slug: 'about-us', defaultHero: 'video-background', accent: '#0ea5e9', dark: false, exampleFocus: 'Company mission, leadership milestones, and team culture' },
  { name: 'Action Plan', slug: 'action-plan', defaultHero: 'video-background', accent: '#10b981', dark: false, exampleFocus: 'Strategic roadmap, quarterly owners, and KPI targets' },
  { name: 'Annual Report', slug: 'annual-report', defaultHero: 'scroll-video', accent: '#6366f1', dark: true, exampleFocus: 'Year-in-review narrative, audited financials, and impact metrics' },
  { name: 'Baby Announcement', slug: 'baby-announcement', defaultHero: 'video-background', accent: '#ec4899', dark: false, exampleFocus: 'Family milestone photos, birth stats, and celebration story' },
  { name: 'Brand Blog', slug: 'brand-blog', defaultHero: 'video-background', accent: '#8b5cf6', dark: false, exampleFocus: 'Editorial deep dive with interactive callouts and media' },
  { name: 'Brand Story', slug: 'brand-story', defaultHero: 'scroll-video', accent: '#f59e0b', dark: true, exampleFocus: 'Origin narrative, craftsmanship steps, and values' },
  { name: 'Brand Style Guide', slug: 'brand-style-guide', defaultHero: 'video-background', accent: '#14b8a6', dark: true, exampleFocus: 'Typography, color tokens, voice principles, and visual plates' },
  { name: 'Case Study', slug: 'case-study', defaultHero: 'scroll-video', accent: '#6366f1', dark: true, exampleFocus: 'Customer challenge, solution steps, and measured outcomes' },
  { name: 'Data Storytelling', slug: 'data-storytelling', defaultHero: 'scroll-video', accent: '#38bdf8', dark: true, exampleFocus: 'Step-by-step dataset findings with animated charts and callouts' },
  { name: 'Digital Magazine', slug: 'digital-magazine', defaultHero: 'scroll-video', accent: '#e11d48', dark: true, exampleFocus: 'Feature journalism with split scroll and photo stacks' },
  { name: 'Event Promotion', slug: 'event-promotion', defaultHero: 'video-background', accent: '#7c3aed', dark: true, exampleFocus: 'Speaker lineup, schedule rail, venue map, and FAQ' },
  { name: 'Executive Summary', slug: 'executive-summary', defaultHero: 'video-background', accent: '#2563eb', dark: false, exampleFocus: 'Board-ready thesis, key numbers, and 12-column chapter index' },
  { name: 'Job Description', slug: 'job-description', defaultHero: 'video-background', accent: '#059669', dark: false, exampleFocus: 'Role impact, 90-day process rail, and team FAQ' },
  { name: 'Magazine Layout', slug: 'magazine-layout', defaultHero: 'video-background', accent: '#db2777', dark: true, exampleFocus: 'Long-form essays, pull quotes, and bento photography' },
  { name: 'Marketing Campaign Timeline', slug: 'marketing-campaign-timeline', defaultHero: 'video-background', accent: '#f97316', dark: true, exampleFocus: 'Multi-channel launch phases and channel performance' },
  { name: 'Newspaper', slug: 'newspaper', defaultHero: 'video-background', accent: '#334155', dark: false, exampleFocus: 'Investigative chronology, map markers, and primary sources' },
  { name: 'Non-Profit Campaign', slug: 'non-profit-campaign', defaultHero: 'scroll-video', accent: '#16a34a', dark: true, exampleFocus: 'Field impact report, donation allocation donut, and dispatch photos' },
  { name: 'One Pager', slug: 'one-pager', defaultHero: 'video-background', accent: '#4f46e5', dark: false, exampleFocus: 'Focused pitch narrative with stacked value cards' },
  { name: 'Performance Improvement Plan', slug: 'performance-improvement-plan', defaultHero: 'video-background', accent: '#0284c7', dark: false, exampleFocus: 'Clear 30/60/90 milestones and measurable outcomes' },
  { name: 'Press Release', slug: 'press-release', defaultHero: 'video-background', accent: '#475569', dark: false, exampleFocus: 'Announcement thesis, executive quotes, and fact sheet' },
  { name: 'Product Launch Timeline', slug: 'product-launch-timeline', defaultHero: 'scroll-video', accent: '#6366f1', dark: true, exampleFocus: 'Countdown milestones, annotated product hotspots, and specs' },
  { name: 'Product Page', slug: 'product-page', defaultHero: 'scroll-video', accent: '#0ea5e9', dark: true, exampleFocus: '360-feel hero scrub, exploded points, and customer FAQ' },
  { name: 'Project Timeline', slug: 'project-timeline', defaultHero: 'video-background', accent: '#14b8a6', dark: false, exampleFocus: 'Phase milestones, risk heatmap, and delivery schedule' },
  { name: 'Promotional Brochure', slug: 'promotional-brochure', defaultHero: 'video-background', accent: '#e11d48', dark: true, exampleFocus: 'Expanding product showcase and interactive gallery' },
  { name: 'Sales Proposal', slug: 'sales-proposal', defaultHero: 'video-background', accent: '#2563eb', dark: false, exampleFocus: 'Tailored ROI chart, implementation timeline, and pricing FAQ' },
  { name: 'SMART Goals', slug: 'smart-goals', defaultHero: 'video-background', accent: '#10b981', dark: false, exampleFocus: 'Specific, measurable targets visualized across quarters' },
  { name: 'SOP', slug: 'sop', defaultHero: 'video-background', accent: '#6366f1', dark: false, exampleFocus: 'Step-by-step standard operating procedure with progress rail' },
  { name: 'Sponsored Content', slug: 'sponsored-content', defaultHero: 'scroll-video', accent: '#f59e0b', dark: true, exampleFocus: 'Interactive partner storytelling with native editorial pacing' },
  { name: 'Timeline', slug: 'timeline', defaultHero: 'scroll-video', accent: '#8b5cf6', dark: true, exampleFocus: 'Chronological scenes with full-screen photography and date badges' },
];

const VARIANT_FLAVORS = [
  { label: 'Flagship', tone: 'Editorial Flagship' },
  { label: 'Data-Led', tone: 'Metrics & Chart Forward' },
  { label: 'Visual Essay', tone: 'Photography & Split Scroll' },
  { label: 'Compact Brief', tone: 'Fast Executive Read' },
  { label: 'Interactive Tour', tone: 'Points, Map & FAQ' },
];

function buildTemplatePage(cat: TemplateCategoryMeta, variantIdx: number): Page {
  const flavor = VARIANT_FLAVORS[variantIdx] ?? VARIANT_FLAVORS[0];
  const baseTokens = cat.dark ? DEFAULT_DESIGN_TOKENS : LIGHT_DESIGN_TOKENS;
  const design = {
    ...baseTokens,
    accentColor: cat.accent,
  };
  const title = `${cat.name} — ${flavor.label}`;
  const heroType = variantIdx === 0 ? cat.defaultHero : variantIdx % 2 === 0 ? 'scroll-video' : 'video-background';
  const heroDef = WIDGET_MAP[heroType];

  const middleWidget =
    variantIdx === 1
      ? { type: 'bar-chart' as const, props: { ...WIDGET_MAP['bar-chart'].defaultProps, heading: `${cat.name}: Key Metrics` } }
      : variantIdx === 2
        ? { type: 'split-scroll' as const, props: { ...WIDGET_MAP['split-scroll'].defaultProps, heading: `${cat.name}: Visual Breakdown` } }
        : variantIdx === 3
          ? { type: 'grid-chapters' as const, props: { ...WIDGET_MAP['grid-chapters'].defaultProps, heading: `${cat.name}: Summary` } }
          : { type: 'stacking-cards' as const, props: { ...WIDGET_MAP['stacking-cards'].defaultProps, heading: `${cat.name}: Highlights` } };

  const thirdWidget =
    variantIdx === 4
      ? { type: 'interactive-map' as const, props: { ...WIDGET_MAP['interactive-map'].defaultProps, heading: `${cat.name}: Footprint` } }
      : { type: 'process-rail' as const, props: { ...WIDGET_MAP['process-rail'].defaultProps, heading: `${cat.name}: Next Steps` } };

  return {
    title,
    description: `${cat.exampleFocus} (${flavor.tone}).`,
    design,
    sections: [
      {
        id: 'sec-hero',
        origin: 'template',
        widget: {
          schemaVersion: 1,
          type: heroType,
          props: {
            ...heroDef.defaultProps,
            heading: title,
            subheading: cat.exampleFocus,
          },
        },
      },
      {
        id: 'sec-body',
        origin: 'template',
        widget: {
          schemaVersion: 1,
          ...middleWidget,
        },
      },
      {
        id: 'sec-close',
        origin: 'template',
        widget: {
          schemaVersion: 1,
          ...thirdWidget,
        },
      },
      {
        id: 'sec-faq',
        origin: 'template',
        widget: {
          schemaVersion: 1,
          type: 'faq-accordion',
          props: {
            ...WIDGET_MAP['faq-accordion'].defaultProps,
            heading: `${cat.name} Details`,
          },
        },
      },
    ],
  };
}

/**
 * Generates 30 categories x 5 (1 flagship + 4 variants) + 1 flagship showcase = 151 templates
 * purely from structured data.
 */
export const TEMPLATES: Template[] = (() => {
  const list: Template[] = [];
  for (const cat of TEMPLATE_CATEGORIES) {
    for (let v = 0; v < 5; v++) {
      const id = `${cat.slug}-${v === 0 ? 'flagship' : `v${v}`}`;
      const page = buildTemplatePage(cat, v);
      list.push({
        id,
        category: cat.name,
        categorySlug: cat.slug,
        variantIndex: v,
        isFlagship: v === 0,
        title: page.title,
        summary: `${cat.exampleFocus} — ${VARIANT_FLAVORS[v].tone}.`,
        estimatedReadMinutes: 3 + (v % 3),
        page,
      });
    }
  }
  // 151st universal blank-canvas flagship starter
  list.push({
    id: 'blank-story-flagship',
    category: 'Data Storytelling',
    categorySlug: 'data-storytelling',
    variantIndex: 0,
    isFlagship: true,
    title: 'Blank Canvas Flagship',
    summary: 'Minimal editorial spine starting with a scroll-video hero and clean narrative blocks.',
    estimatedReadMinutes: 3,
    page: buildTemplatePage(TEMPLATE_CATEGORIES[9], 0),
  });
  return list;
})();

export function getTemplateById(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getTemplatesByCategory(categorySlug: string): Template[] {
  return TEMPLATES.filter((t) => t.categorySlug === categorySlug);
}
