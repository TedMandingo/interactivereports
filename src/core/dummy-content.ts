import { DEFAULT_DESIGN_TOKENS } from './theme.ts';
import { WIDGET_MAP } from './widgets-catalog.ts';
import type { Page } from './types.ts';

export type DummyAsset = {
  filename: string;
  title: string;
  kind: 'csv' | 'markdown' | 'json';
  mimeType: string;
  description: string;
  content: string;
};

export const SAMPLE_STORY_PAGE: Page = {
  title: 'Global Clean Grid 2026 (Sample)',
  description: 'A ready-to-edit sample scroll story with scrub hero, split narrative, bar race, and interactive map.',
  footerText: 'Sample Story · ScrollCraft Dummy Content',
  design: { ...DEFAULT_DESIGN_TOKENS },
  sections: [
    {
      id: 'sec-hero',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'scroll-video',
        props: {
          ...WIDGET_MAP['scroll-video'].defaultProps,
          heading: 'Global Clean Grid 2026',
          subheading: 'Scroll to scrub 230 frames while exploring how storage and renewables reshaped power.',
        },
      },
    },
    {
      id: 'sec-focus',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'focus-text',
        props: {
          kicker: 'Core Finding',
          sentence: 'Battery storage crossed cost parity in 2024 and unlocked 24-hour clean baseload.',
        },
      },
    },
    {
      id: 'sec-split',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'split-scroll',
        props: WIDGET_MAP['split-scroll'].defaultProps,
      },
    },
    {
      id: 'sec-race',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'bar-race',
        props: WIDGET_MAP['bar-race'].defaultProps,
      },
    },
    {
      id: 'sec-map',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'interactive-map',
        props: WIDGET_MAP['interactive-map'].defaultProps,
      },
    },
    {
      id: 'sec-faq',
      origin: 'template',
      widget: {
        schemaVersion: 1,
        type: 'faq-accordion',
        props: WIDGET_MAP['faq-accordion'].defaultProps,
      },
    },
  ],
};

export const DUMMY_ASSETS: DummyAsset[] = [
  {
    filename: 'energy-transition-2026.csv',
    title: 'Energy Transition 2026 Dataset (CSV)',
    kind: 'csv',
    mimeType: 'text/csv; charset=utf-8',
    description: 'Clean energy capacity & storage figures across 6 regions — ideal for testing CSV upload & charts.',
    content: [
      'Region,Solar_GW,Wind_GW,Storage_GWh,YoY_Growth_Pct',
      'North America,185,142,68,24',
      'Europe,210,195,54,29',
      'East Asia,420,310,140,34',
      'Latin America,76,58,19,21',
      'Middle East & Africa,64,32,16,38',
      'Oceania,48,29,22,27',
    ].join('\n'),
  },
  {
    filename: 'urban-mobility-report.md',
    title: 'Urban Mobility & Night Rail Brief (Markdown)',
    kind: 'markdown',
    mimeType: 'text/markdown; charset=utf-8',
    description: 'Multi-city narrative with dates (2018-2026) and places (Rotterdam, Singapore, Tokyo, London) for map + timeline generation.',
    content: [
      '# The Quiet Return of Night Rail & Clean Ports (2018-2026)',
      '',
      'Between 2018 and 2026, transit authorities in London, Rotterdam, Singapore, and Tokyo invested heavily in electrified corridors.',
      '',
      '## Key Metrics',
      '- Ridership growth: 44 %',
      '- Shore power adoption: 78 %',
      '- Average delay reduction: 31 %',
      '',
      '## Regional Highlights',
      'Rotterdam deployed zero-emission shore power across 18 berths. Singapore scaled green methanol bunkering. Tokyo upgraded high-speed signaling.',
    ].join('\n'),
  },
  {
    filename: 'sample-story-config.json',
    title: 'Sample Multi-Section Story (JSON)',
    kind: 'json',
    mimeType: 'application/json; charset=utf-8',
    description: 'Complete Page JSON schema with 6 sections (scroll-video, focus-text, split-scroll, bar-race, interactive-map, faq-accordion).',
    content: JSON.stringify(SAMPLE_STORY_PAGE, null, 2),
  },
];

export function getDummyAsset(filename: string): DummyAsset | undefined {
  return DUMMY_ASSETS.find((a) => a.filename === filename);
}
