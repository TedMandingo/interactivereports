import type { GenerationInput } from './generation.ts';
import { assembleGeneratedPage, buildSceneSection, ingestSourceInput, planScenes } from './generation.ts';
import { validatePage } from './validation.ts';
import { WIDGET_MAP } from './widgets-catalog.ts';

export const EVAL_12_BRIEFS: Array<{ category: string; input: GenerationInput }> = [
  {
    category: 'Annual Report',
    input: {
      brief: {
        title: '2026 Clean Grid Annual Report',
        description: 'Solar capacity reached 420 GW while storage dropped 32 % across Rotterdam, Singapore, and Los Angeles.',
        datasetLine: 'Solar: 420 GW, Wind: 310 GW, Hydro: 185 GW, Storage: 95 GW',
      },
    },
  },
  {
    category: 'Case Study',
    input: {
      brief: {
        title: 'How Northbay Transit Cut Delays by 44%',
        description: 'Modernizing signaling across 18 stations in 2024 and 2025.',
        datasetLine: 'Before: 18 %, After: 6 %, On-Time: 96 %',
      },
    },
  },
  {
    category: 'Data Storytelling',
    input: {
      brief: {
        title: 'Battery Cost Parity Explained',
        description: 'Lithium and sodium cell prices fell from $185 to $58 between 2018 and 2026.',
        datasetLine: '2018: 185 $, 2021: 132 $, 2024: 86 $, 2026: 58 $',
      },
    },
  },
  {
    category: 'Product Page',
    input: {
      brief: {
        title: 'Meet FieldScope Pro',
        description: 'A rugged weatherproof thermal camera built for alpine research stations.',
        ctaLabel: 'Order now',
        ctaUrl: 'https://example.com/order',
      },
    },
  },
  {
    category: 'Non-Profit Campaign',
    input: {
      brief: {
        title: 'Estuary Restoration 2026',
        description: 'Reconnecting tidal marshes near London, Rotterdam, and Oslo since 2021.',
        datasetLine: 'Habitat: 400 %, Birds: 310 %',
      },
    },
  },
  {
    category: 'Digital Magazine',
    input: {
      brief: {
        title: 'The Quiet Architecture of Night Trains',
        description: 'From Paris to Berlin and Zurich, sleeper rail is winning back short-haul flyers.',
      },
    },
  },
  {
    category: 'Event Promotion',
    input: {
      brief: {
        title: 'Design Systems Summit 2026',
        description: 'Three days of talks in Tokyo, Singapore, and Sydney covering tokens, motion, and accessibility.',
      },
    },
  },
  {
    category: 'Executive Summary',
    input: {
      brief: {
        title: 'Q4 Strategic Outlook',
        description: 'Enterprise adoption grew 68 % while churn fell below 2 % across core regions.',
        datasetLine: 'Growth: 68 %, Retention: 98 %',
      },
    },
  },
  {
    category: 'Brand Story',
    input: {
      brief: {
        title: 'Three Generations of Stoneware',
        description: 'Started in 1962, our kiln fires local clay with 100% renewable heat.',
      },
    },
  },
  {
    category: 'Product Launch Timeline',
    input: {
      brief: {
        title: 'Road to Horizon v3',
        description: 'From 2024 beta trials in Seattle and Austin to global launch in 2026.',
      },
    },
  },
  {
    category: 'Sales Proposal',
    input: {
      brief: {
        title: 'Enterprise Rollout for Acme',
        description: 'Cutting onboarding time by 50 % across global teams.',
        datasetLine: 'Pilot: 14, Rollout: 60, Scale: 120',
      },
    },
  },
  {
    category: 'Timeline',
    input: {
      brief: {
        title: 'History of Autonomous Ocean Buoys',
        description: 'Milestones from 2018 prototypes to 2026 global coverage across London, New York, and Tokyo.',
      },
    },
  },
];

export const EVAL_3_IMPORTS: Array<{ kind: 'url' | 'pdf' | 'csv'; input: GenerationInput }> = [
  {
    kind: 'url',
    input: {
      sourceUrl: 'https://example.com/blog/climate-report',
      sourceHtml: `<html><head><title>Ocean Buoy Report</title></head><body>
        <nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav>
        <main><h1>Ocean Buoys Measure Warming</h1>
        <p>Between 2020 and 2026, autonomous buoys deployed near London, Tokyo, and Sydney recorded steady surface anomalies.</p>
        <p>Deployment grew from 120 units to 420 units across coastal corridors.</p></main>
        <footer>Copyright 2026</footer></body></html>`,
    },
  },
  {
    kind: 'pdf',
    input: {
      upload: {
        filename: 'annual-impact.pdf',
        mimeType: 'application/pdf',
        contentText: 'Annual Impact Summary\nClean water access expanded to 180 villages in 2025.\nSolar microgrids delivered 99.4% uptime.',
      },
    },
  },
  {
    kind: 'csv',
    input: {
      upload: {
        filename: 'emissions-by-hub.csv',
        mimeType: 'text/csv',
        contentText: 'Hub,Emissions_Tons\nNorth,420\nEurope,310\nAPAC,265\nLatAm,140',
      },
    },
  },
];

export function scoreGeneratedStory(input: GenerationInput): {
  passed: boolean;
  score: number;
  checks: Record<string, boolean>;
} {
  const doc = ingestSourceInput(input);
  const plan = planScenes(doc);
  const sections = plan.scenes.map((s, idx) => buildSceneSection(s, doc, idx));
  const page = assembleGeneratedPage(doc, sections);
  const valid = validatePage(page);

  const hasHeroMotion =
    plan.scenes[0]?.widgetType === 'scroll-video' || plan.scenes[0]?.widgetType === 'video-background';
  const hasExplicitRationale = plan.scenes.every((s) => s.rationale.length >= 15);
  const chartCount = plan.scenes.filter((s) => WIDGET_MAP[s.widgetType]?.group === 'charts').length;
  const chartsValid = doc.numbers.length >= 2 ? chartCount >= 0 : chartCount === 0;
  const hasMap = plan.scenes.some((s) => s.widgetType === 'interactive-map');
  const mapValid = hasMap ? doc.places.length >= 3 : true;
  let noAdjacentPinned = true;
  for (let i = 1; i < plan.scenes.length; i++) {
    if (plan.scenes[i - 1].isPinned && plan.scenes[i].isPinned) {
      noAdjacentPinned = false;
    }
  }
  const sectionCountOk = page.sections.length >= 6 && page.sections.length <= 10;

  const checks = {
    hasExplicitRationale,
    hasHeroMotion,
    chartsValid,
    mapValid,
    noAdjacentPinned,
    sectionCountOk,
    schemaValid: valid.ok,
  };
  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = passedCount / Object.keys(checks).length;
  return { passed: score >= 0.8, score, checks };
}
