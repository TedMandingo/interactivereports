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
  titles: string[];
};

export const TEMPLATE_CATEGORIES: TemplateCategoryMeta[] = [
  {
    name: 'About Me',
    slug: 'about-me',
    defaultHero: 'video-background',
    accent: '#6366f1',
    dark: true,
    exampleFocus: 'Personal portfolio, career timeline, and selected work',
    titles: [
      'Immersive Photographer About Me',
      'Architect Portfolio',
      'Brand Strategist Portfolio',
      'Filmmaker Portfolio',
      'Photographer Portfolio',
      'Product Designer Portfolio',
    ],
  },
  {
    name: 'About Us Page',
    slug: 'about-us',
    defaultHero: 'video-background',
    accent: '#0ea5e9',
    dark: false,
    exampleFocus: 'Company mission, leadership milestones, and team culture',
    titles: [
      'Meet-the-Studio About Us',
      'Architecture Firm About Page',
      'Nonprofit About Page',
      'Software Company About Page',
      'Wellness Brand About Page',
    ],
  },
  {
    name: 'Action Plan',
    slug: 'action-plan',
    defaultHero: 'video-background',
    accent: '#10b981',
    dark: false,
    exampleFocus: 'Strategic roadmap, quarterly owners, and KPI targets',
    titles: [
      'Team Action Plan',
      'Customer Retention Plan',
      'Market Expansion Plan',
      'Onboarding Overhaul Plan',
      'Product Roadmap Sprint Plan',
    ],
  },
  {
    name: 'Annual Report',
    slug: 'annual-report',
    defaultHero: 'scroll-video',
    accent: '#6366f1',
    dark: true,
    exampleFocus: 'Year-in-review narrative, audited financials, and impact metrics',
    titles: [
      'Editorial Annual Report',
      'Nonprofit Annual Report',
      'Retail Brand Annual Report',
      'Startup Year in Review',
      'University Department Report',
    ],
  },
  {
    name: 'Baby Announcement',
    slug: 'baby-announcement',
    defaultHero: 'video-background',
    accent: '#ec4899',
    dark: false,
    exampleFocus: 'Family milestone photos, birth stats, and celebration story',
    titles: [
      'Envelope Baby Announcement',
      'Baby Boy Announcement',
      "It's a Girl Announcement",
      'Newborn Announcement',
      'Twins Announcement',
    ],
  },
  {
    name: 'Brand Blog',
    slug: 'brand-blog',
    defaultHero: 'video-background',
    accent: '#8b5cf6',
    dark: false,
    exampleFocus: 'Editorial deep dive with interactive callouts and media',
    titles: [
      'Immersive Brand Blog Post',
      'Design Systems Post',
      'Founder Journey Post',
      'Remote Culture Post',
      'Sustainable Packaging Post',
    ],
  },
  {
    name: 'Brand Story',
    slug: 'brand-story',
    defaultHero: 'scroll-video',
    accent: '#f59e0b',
    dark: true,
    exampleFocus: 'Origin narrative, craftsmanship steps, and values',
    titles: [
      'Cinematic Brand Story',
      'Design Studio Brand Story',
      'Outdoor Gear Brand Story',
      'Skincare Brand Story',
      'Sustainable Fashion Brand Story',
    ],
  },
  {
    name: 'Brand Style Guide',
    slug: 'brand-style-guide',
    defaultHero: 'video-background',
    accent: '#14b8a6',
    dark: true,
    exampleFocus: 'Typography, color tokens, voice principles, and visual plates',
    titles: [
      'Living Brand Book',
      'Fashion Brand Guidelines',
      'Fitness App Brand Guide',
      'Food Brand Style Guide',
      'Tech Brand Style Guide',
    ],
  },
  {
    name: 'Case Study',
    slug: 'case-study',
    defaultHero: 'scroll-video',
    accent: '#6366f1',
    dark: true,
    exampleFocus: 'Customer challenge, solution steps, and measured outcomes',
    titles: [
      'Results-First Case Study',
      'App Redesign Case Study',
      'Campaign Case Study',
      'Ecommerce Growth Case Study',
      'Rebrand Case Study',
    ],
  },
  {
    name: 'Data Storytelling',
    slug: 'data-storytelling',
    defaultHero: 'scroll-video',
    accent: '#38bdf8',
    dark: true,
    exampleFocus: 'Step-by-step dataset findings with animated charts and callouts',
    titles: [
      'You-Draw-It Data Story',
      'A Warming Decade',
      'Cities in Motion',
      'How We Watch Now',
      'The Sleep Gap',
    ],
  },
  {
    name: 'Digital Magazine',
    slug: 'digital-magazine',
    defaultHero: 'scroll-video',
    accent: '#e11d48',
    dark: true,
    exampleFocus: 'Feature journalism with split scroll and photo stacks',
    titles: [
      'Night Issue Digital Magazine',
      'Design Quarterly',
      'Lifestyle Magazine Issue',
      'Music Magazine Issue',
      'Travel Magazine Issue',
    ],
  },
  {
    name: 'Event Promotion',
    slug: 'event-promotion',
    defaultHero: 'video-background',
    accent: '#7c3aed',
    dark: true,
    exampleFocus: 'Speaker lineup, schedule rail, venue map, and FAQ',
    titles: [
      'Festival Poster Event Page',
      'Food Fair Promo',
      'Music Festival Promo',
      'Tech Conference Promo',
      'Wellness Retreat Promo',
    ],
  },
  {
    name: 'Executive Summary',
    slug: 'executive-summary',
    defaultHero: 'video-background',
    accent: '#2563eb',
    dark: false,
    exampleFocus: 'Board-ready thesis, key numbers, and 12-column chapter index',
    titles: [
      'Board Memo Executive Summary',
      'Annual Plan Summary',
      'Funding Memo Summary',
      'Go-To-Market Summary',
      'Product Strategy Summary',
    ],
  },
  {
    name: 'Job Description',
    slug: 'job-description',
    defaultHero: 'video-background',
    accent: '#059669',
    dark: false,
    exampleFocus: 'Role impact, 90-day process rail, and team FAQ',
    titles: [
      'Role-Card Job Description',
      'Backend Engineer Role',
      'Customer Success Lead Role',
      'Data Analyst Role',
      'Marketing Manager Role',
    ],
  },
  {
    name: 'Magazine Layout',
    slug: 'magazine-layout',
    defaultHero: 'video-background',
    accent: '#db2777',
    dark: true,
    exampleFocus: 'Long-form essays, pull quotes, and bento photography',
    titles: [
      'Print-Style Magazine Feature',
      'AI in Design Feature',
      'City Reinvention Feature',
      'Hybrid Creativity Feature',
      'Slow Living Feature',
    ],
  },
  {
    name: 'Marketing Campaign Timeline',
    slug: 'marketing-campaign-timeline',
    defaultHero: 'video-background',
    accent: '#f97316',
    dark: true,
    exampleFocus: 'Multi-channel launch phases and channel performance',
    titles: [
      'Campaign Plan & Channel Calendar',
      'Holiday Campaign Timeline',
      'Product Teaser Campaign',
      'Rebrand Rollout Timeline',
      'Summer Sale Campaign',
    ],
  },
  {
    name: 'Newspaper',
    slug: 'newspaper',
    defaultHero: 'video-background',
    accent: '#334155',
    dark: false,
    exampleFocus: 'Investigative chronology, map markers, and primary sources',
    titles: [
      'Broadsheet Front Page',
      'City Dispatch Front Page',
      'Coastal Herald Front Page',
      'Metro News Front Page',
      'Regional Tribune Front Page',
    ],
  },
  {
    name: 'Non-Profit Campaign',
    slug: 'non-profit-campaign',
    defaultHero: 'scroll-video',
    accent: '#16a34a',
    dark: true,
    exampleFocus: 'Field impact report, donation allocation donut, and dispatch photos',
    titles: [
      'Charity Appeal Campaign Page',
      'Food Bank Campaign',
      'Literacy Campaign',
      'Reforestation Campaign',
      'Shelter Campaign',
    ],
  },
  {
    name: 'One Pager',
    slug: 'one-pager',
    defaultHero: 'video-background',
    accent: '#4f46e5',
    dark: false,
    exampleFocus: 'Focused pitch narrative with stacked value cards',
    titles: [
      'Immersive Product One-Pager',
      'App One-Pager',
      'Investor One-Pager',
      'Service One-Pager',
      'Startup Pitch One-Pager',
    ],
  },
  {
    name: 'Performance Improvement Plan',
    slug: 'performance-improvement-plan',
    defaultHero: 'video-background',
    accent: '#0284c7',
    dark: false,
    exampleFocus: 'Clear 30/60/90 milestones and measurable outcomes',
    titles: [
      'Supportive Performance Improvement Plan',
      'Communication PIP',
      'Leadership Development Plan',
      'Quality Improvement Plan',
      'Sales Performance Plan',
    ],
  },
  {
    name: 'Press Release',
    slug: 'press-release',
    defaultHero: 'video-background',
    accent: '#475569',
    dark: false,
    exampleFocus: 'Announcement thesis, executive quotes, and fact sheet',
    titles: [
      'Newsroom Press Release',
      'Executive Hire Release',
      'Milestone Announcement',
      'Partnership Announcement',
      'Product Launch Release',
    ],
  },
  {
    name: 'Product Launch Timeline',
    slug: 'product-launch-timeline',
    defaultHero: 'scroll-video',
    accent: '#6366f1',
    dark: true,
    exampleFocus: 'Countdown milestones, annotated product hotspots, and specs',
    titles: [
      'Launch Control Timeline',
      'App Launch Timeline',
      'Cosmetics Launch Timeline',
      'EV Launch Timeline',
      'Game Launch Timeline',
    ],
  },
  {
    name: 'Product Page',
    slug: 'product-page',
    defaultHero: 'scroll-video',
    accent: '#0ea5e9',
    dark: true,
    exampleFocus: '360-feel hero scrub, exploded points, and customer FAQ',
    titles: [
      'Product Feature Page',
      'Backpack Ad Feature',
      'Coffee Maker Ad Feature',
      'Skincare Serum Ad Feature',
      'Smartwatch Ad Feature',
    ],
  },
  {
    name: 'Project Timeline',
    slug: 'project-timeline',
    defaultHero: 'video-background',
    accent: '#14b8a6',
    dark: false,
    exampleFocus: 'Phase milestones, risk heatmap, and delivery schedule',
    titles: [
      'Blueprint Project Timeline',
      'App Build Timeline',
      'Brand Refresh Timeline',
      'Event Production Timeline',
      'Office Relocation Timeline',
    ],
  },
  {
    name: 'Promotional Brochure',
    slug: 'promotional-brochure',
    defaultHero: 'video-background',
    accent: '#e11d48',
    dark: true,
    exampleFocus: 'Expanding product showcase and interactive gallery',
    titles: [
      'Unfolding Tri-fold Brochure',
      'Gym Membership Brochure',
      'Real Estate Brochure',
      'Spa Package Brochure',
      'Travel Package Brochure',
    ],
  },
  {
    name: 'Sales Proposal',
    slug: 'sales-proposal',
    defaultHero: 'video-background',
    accent: '#2563eb',
    dark: false,
    exampleFocus: 'Tailored ROI chart, implementation timeline, and pricing FAQ',
    titles: [
      'Signable Sales Proposal',
      'Consulting Proposal',
      'Event Production Proposal',
      'Marketing Retainer Proposal',
      'Software Development Proposal',
    ],
  },
  {
    name: 'SMART Goals',
    slug: 'smart-goals',
    defaultHero: 'video-background',
    accent: '#10b981',
    dark: false,
    exampleFocus: 'Specific, measurable targets visualized across quarters',
    titles: [
      'One SMART Goal, Planned and Tracked',
      'Hire the Team Goal',
      'Improve NPS Goal',
      'Launch Product Goal',
      'Reduce Churn Goal',
    ],
  },
  {
    name: 'SOP',
    slug: 'sop',
    defaultHero: 'video-background',
    accent: '#6366f1',
    dark: false,
    exampleFocus: 'Step-by-step standard operating procedure with progress rail',
    titles: [
      'Standard Operating Procedure',
      'Content Publishing SOP',
      'Hiring Process SOP',
      'Incident Response SOP',
      'Returns Handling SOP',
    ],
  },
  {
    name: 'Sponsored Content',
    slug: 'sponsored-content',
    defaultHero: 'scroll-video',
    accent: '#f59e0b',
    dark: true,
    exampleFocus: 'Interactive partner storytelling with native editorial pacing',
    titles: [
      'Immersive Sponsored Story',
      'Fintech Tips Sponsored Story',
      'Home Office Sponsored Story',
      'Productivity Sponsored Story',
      'Remote Tools Sponsored Story',
    ],
  },
  {
    name: 'Timeline',
    slug: 'timeline',
    defaultHero: 'scroll-video',
    accent: '#8b5cf6',
    dark: true,
    exampleFocus: 'Chronological scenes with full-screen photography and date badges',
    titles: [
      'Immersive History Timeline',
      'Company History Timeline',
      'History of Flight Timeline',
      'Music Evolution Timeline',
      'Space Exploration Timeline',
    ],
  },
];

function buildTemplatePage(cat: TemplateCategoryMeta, title: string, variantIdx: number): Page {
  const baseTokens = cat.dark ? DEFAULT_DESIGN_TOKENS : LIGHT_DESIGN_TOKENS;
  const design = {
    ...baseTokens,
    accentColor: cat.accent,
  };
  const heroType = variantIdx === 0 ? cat.defaultHero : variantIdx % 2 === 0 ? 'scroll-video' : 'video-background';
  const heroDef = WIDGET_MAP[heroType];

  const middleWidget =
    variantIdx === 1
      ? { type: 'bar-chart' as const, props: { ...WIDGET_MAP['bar-chart'].defaultProps, heading: `${title}: Key Metrics` } }
      : variantIdx === 2
        ? { type: 'split-scroll' as const, props: { ...WIDGET_MAP['split-scroll'].defaultProps, heading: `${title}: Visual Story` } }
        : variantIdx === 3
          ? { type: 'grid-chapters' as const, props: { ...WIDGET_MAP['grid-chapters'].defaultProps, heading: `${title}: Chapters` } }
          : variantIdx === 4
            ? { type: 'timeline' as const, props: { ...WIDGET_MAP['timeline'].defaultProps, heading: `${title}: Milestones` } }
            : { type: 'stacking-cards' as const, props: { ...WIDGET_MAP['stacking-cards'].defaultProps, heading: `${title}: Highlights` } };

  const thirdWidget =
    variantIdx === 4
      ? { type: 'interactive-map' as const, props: { ...WIDGET_MAP['interactive-map'].defaultProps, heading: `${title}: Locations` } }
      : { type: 'process-rail' as const, props: { ...WIDGET_MAP['process-rail'].defaultProps, heading: `${title}: Flow` } };

  return {
    title,
    description: `${cat.exampleFocus}.`,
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
            heading: `${cat.name} Notes`,
          },
        },
      },
    ],
  };
}

/**
 * Generates all 151 templates across 30 categories (About Me = 6, other 29 categories = 5 each = 151).
 */
export const TEMPLATES: Template[] = (() => {
  const list: Template[] = [];
  for (const cat of TEMPLATE_CATEGORIES) {
    cat.titles.forEach((title, v) => {
      const slugPart = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const id = v === 0 ? `${cat.slug}-flagship` : `${cat.slug}-${slugPart}`;
      const page = buildTemplatePage(cat, title, v);
      list.push({
        id,
        category: cat.name,
        categorySlug: cat.slug,
        variantIndex: v,
        isFlagship: v === 0,
        title,
        summary: `${cat.exampleFocus} — ${v === 0 ? 'Flagship' : 'Variant'}.`,
        estimatedReadMinutes: 3 + (v % 3),
        page,
      });
    });
  }
  return list;
})();

export function getTemplateById(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getTemplatesByCategory(categorySlug: string): Template[] {
  return TEMPLATES.filter((t) => t.categorySlug === categorySlug);
}
