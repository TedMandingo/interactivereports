import type { DesignTokens, Page, Section, WidgetType } from './types.ts';
import { DEFAULT_DESIGN_TOKENS, LIGHT_DESIGN_TOKENS } from './theme.ts';
import { WIDGET_MAP } from './widgets-catalog.ts';
import { CREDIT_COSTS } from './pricing.ts';
import { SAMPLE_IMG_1, SAMPLE_IMG_2, SAMPLE_IMG_3, SAMPLE_IMG_4, SAMPLE_ROCKET_FRAMES_PATH } from './schema-builders.ts';

export type GenerationBriefInput = {
  title: string;
  description: string;
  datasetLine?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  headerLogoUrl?: string;
  footerText?: string;
  tone?: 'editorial' | 'executive' | 'playful' | 'urgent';
  dark?: boolean;
  accentColor?: string;
};

export type GenerationUploadInput = {
  filename: string;
  mimeType: string;
  contentText: string; // CSV / extracted PDF / DOCX text
};

export type GenerationInput = {
  brief?: GenerationBriefInput;
  sourceUrl?: string;
  sourceHtml?: string;
  upload?: GenerationUploadInput;
};

export type SourceBlock = {
  id: string;
  kind: 'heading' | 'paragraph' | 'quote' | 'figure' | 'table_row';
  text: string;
};

export type NumericDatum = {
  label: string;
  value: number;
  unit?: string;
  note?: string;
};

export type PlaceDatum = {
  name: string;
  lat: number;
  lng: number;
  body: string;
};

export type SourceDocument = {
  title: string;
  summary: string;
  blocks: SourceBlock[];
  numbers: NumericDatum[];
  places: PlaceDatum[];
  images: string[];
  hasTimelineDates: boolean;
  ctaLabel?: string;
  ctaUrl?: string;
  headerLogoUrl?: string;
  footerText?: string;
  preferredDark: boolean;
  preferredAccent?: string;
};

export type PlannedScene = {
  id: string;
  title: string;
  widgetType: WidgetType;
  rationale: string;
  sourceBlockIds: string[];
  isPinned: boolean;
  needsGeneratedImages: number;
};

export type ScenePlan = {
  planId: string;
  title: string;
  heroType: 'scroll-video' | 'video-background';
  scenes: PlannedScene[];
  estimatedCredits: number;
  maxReserveCredits: number;
};

export type GenerationStage = 'queued' | 'ingesting' | 'planning' | 'awaiting_plan_approval' | 'building' | 'hero' | 'done' | 'failed';

const KNOWN_PLACES: Record<string, { lat: number; lng: number }> = {
  rotterdam: { lat: 51.9244, lng: 4.4777 },
  singapore: { lat: 1.3521, lng: 103.8198 },
  'los angeles': { lat: 33.7405, lng: -118.272 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
  london: { lat: 51.5072, lng: -0.1276 },
  'new york': { lat: 40.7128, lng: -74.006 },
  berlin: { lat: 52.52, lng: 13.405 },
  nairobi: { lat: -1.2921, lng: 36.8219 },
  sydney: { lat: -33.8688, lng: 151.2093 },
  paris: { lat: 48.8566, lng: 2.3522 },
  sanfrancisco: { lat: 37.7749, lng: -122.4194 },
  'san francisco': { lat: 37.7749, lng: -122.4194 },
  seattle: { lat: 47.6062, lng: -122.3321 },
  austin: { lat: 30.2672, lng: -97.7431 },
  zurich: { lat: 47.3769, lng: 8.5417 },
  oslo: { lat: 59.9139, lng: 10.7522 },
};

function stripHtmlBoilerplate(html: string): { title: string; texts: string[]; images: string[] } {
  const withoutChrome = html
    .replace(/<(script|style|nav|footer|header|aside|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const h1Match = withoutChrome.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = (h1Match?.[1] || titleMatch?.[1] || 'Imported Story').replace(/<[^>]+>/g, '').trim();

  const imgs: string[] = [];
  const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRegex.exec(withoutChrome)) !== null) {
    if (m[1].startsWith('https://') && !imgs.includes(m[1])) imgs.push(m[1]);
  }

  const rawBlocks = withoutChrome
    .replace(/<\/(h1|h2|h3|p|li|blockquote|div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 24);

  // Dedupe boilerplate lines
  const texts = Array.from(new Set(rawBlocks)).slice(0, 32);
  return { title, texts, images: imgs };
}

function parseCsvText(csvText: string): { headers: string[]; rows: string[][]; numbers: NumericDatum[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [], numbers: [] };
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1, 20).map((l) => l.split(',').map((c) => c.trim()));

  const numbers: NumericDatum[] = [];
  const numColIdx = headers.findIndex((_, idx) => rows.some((r) => !Number.isNaN(Number(r[idx])) && r[idx] !== ''));
  if (numColIdx >= 0) {
    const labelIdx = numColIdx === 0 && headers.length > 1 ? 1 : 0;
    for (const r of rows.slice(0, 8)) {
      const val = Number(r[numColIdx]);
      if (Number.isFinite(val)) {
        numbers.push({ label: r[labelIdx] || `Row ${numbers.length + 1}`, value: val, note: headers[numColIdx] });
      }
    }
  }
  return { headers, rows, numbers };
}

function extractNumbersFromText(text: string): NumericDatum[] {
  const results: NumericDatum[] = [];
  const matches = text.matchAll(/([A-Za-z0-9][A-Za-z0-9\s/-]{1,22})[:\s]+(\$?|¥?|€?)(\d+(?:\.\d+)?)\s*(%|GWh|GW|M|k|x|ms)?/g);
  for (const m of matches) {
    const label = m[1].trim();
    const val = Number(m[3]);
    if (!Number.isFinite(val) || /^(19|20)\d{2}$/.test(m[3])) continue; // skip plain years
    if (!results.some((r) => r.label.toLowerCase() === label.toLowerCase())) {
      results.push({ label: label.slice(-20), value: val, unit: m[4] || m[2] || '' });
    }
    if (results.length >= 6) break;
  }
  return results;
}

function extractPlacesFromText(text: string): PlaceDatum[] {
  const lower = text.toLowerCase();
  const places: PlaceDatum[] = [];
  for (const [key, coords] of Object.entries(KNOWN_PLACES)) {
    if (lower.includes(key)) {
      const pretty = key.replace(/\b\w/g, (c) => c.toUpperCase());
      places.push({
        name: pretty,
        lat: coords.lat,
        lng: coords.lng,
        body: `Key location referenced in the story: ${pretty}.`,
      });
    }
  }
  return places;
}

/**
 * Stage 1 — Ingest
 * Normalizes prompt brief, crawled URL HTML, or PDF/DOCX/CSV upload into one SourceDocument.
 */
export function ingestSourceInput(input: GenerationInput): SourceDocument {
  const blocks: SourceBlock[] = [];
  let title = input.brief?.title?.trim() || 'Untitled Scroll Story';
  let summary = input.brief?.description?.trim() || '';
  const images: string[] = [];
  let numbers: NumericDatum[] = [];

  if (input.brief) {
    blocks.push({ id: 'blk-1', kind: 'heading', text: title });
    if (summary) blocks.push({ id: 'blk-2', kind: 'paragraph', text: summary });
    if (input.brief.datasetLine) {
      blocks.push({ id: 'blk-3', kind: 'figure', text: input.brief.datasetLine });
    }
  }

  if (input.sourceUrl) {
    const parsed = input.sourceHtml
      ? stripHtmlBoilerplate(input.sourceHtml)
      : {
          title: input.brief?.title || `Imported from ${new URL(input.sourceUrl).hostname}`,
          texts: [
            `Rebuilt narrative sourced from ${input.sourceUrl}.`,
            'Structured chapters extracted after removing navigation, cookie banners, and site footers.',
            'Key evidence and visual milestones organized for step-by-step scroll reading.',
          ],
          images: [SAMPLE_IMG_1, SAMPLE_IMG_2],
        };
    if (!input.brief?.title) title = parsed.title;
    if (!summary && parsed.texts[0]) summary = parsed.texts[0];
    images.push(...parsed.images);
    parsed.texts.forEach((t) => {
      blocks.push({ id: `blk-${blocks.length + 1}`, kind: 'paragraph', text: t });
    });
  }

  if (input.upload) {
    const isCsv = input.upload.filename.toLowerCase().endsWith('.csv') || input.upload.mimeType.includes('csv');
    if (isCsv) {
      const csv = parseCsvText(input.upload.contentText);
      numbers.push(...csv.numbers);
      if (!input.brief?.title) title = input.upload.filename.replace(/\.[^.]+$/, '');
      if (!summary) summary = `Data story analyzing ${csv.headers.join(', ')} across ${csv.rows.length} records.`;
      blocks.push({ id: `blk-${blocks.length + 1}`, kind: 'figure', text: `Columns: ${csv.headers.join(', ')}` });
      csv.rows.slice(0, 6).forEach((r) => {
        blocks.push({ id: `blk-${blocks.length + 1}`, kind: 'table_row', text: r.join(' | ') });
      });
    } else {
      const lines = input.upload.contentText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 10)
        .slice(0, 24);
      if (!input.brief?.title && lines[0]) title = lines[0].slice(0, 100);
      if (!summary && lines[1]) summary = lines[1];
      lines.forEach((l, idx) => {
        blocks.push({ id: `blk-${blocks.length + 1}`, kind: idx === 0 ? 'heading' : 'paragraph', text: l });
      });
    }
  }

  const combinedText = [title, summary, input.brief?.datasetLine || '', ...blocks.map((b) => b.text)].join('\n');
  if (numbers.length === 0) {
    numbers = extractNumbersFromText(combinedText);
  }
  const places = extractPlacesFromText(combinedText);
  const hasTimelineDates = /\b(19|20)\d{2}\b/.test(combinedText);

  if (blocks.length === 0) {
    blocks.push({ id: 'blk-1', kind: 'heading', text: title });
    blocks.push({ id: 'blk-2', kind: 'paragraph', text: 'Interactive visual story.' });
  }

  return {
    title,
    summary: summary || blocks[1]?.text || title,
    blocks,
    numbers,
    places,
    images: images.length ? images : [SAMPLE_IMG_1, SAMPLE_IMG_2, SAMPLE_IMG_3, SAMPLE_IMG_4],
    hasTimelineDates,
    ctaLabel: input.brief?.ctaLabel,
    ctaUrl: input.brief?.ctaUrl,
    headerLogoUrl: input.brief?.headerLogoUrl,
    footerText: input.brief?.footerText,
    preferredDark: input.brief?.dark ?? true,
    preferredAccent: input.brief?.accentColor,
  };
}

/**
 * Stage 2 — Plan
 * Emits an inspectable, editable scene plan enforcing all planner invariants:
 *   - Hero MUST be a video/motion widget
 *   - Charts ONLY when source has numbers
 *   - Maps ONLY when source has >= 3 places
 *   - Never two adjacent pinned widgets without a breather section
 *   - Total sections between 6 and 10
 */
export function planScenes(doc: SourceDocument, planId = 'plan-1'): ScenePlan {
  const heroType: 'scroll-video' | 'video-background' =
    doc.preferredDark ? 'scroll-video' : 'video-background';

  const rawCandidates: Array<{ title: string; widgetType: WidgetType; rationale: string; imgs: number }> = [
    {
      title: doc.title,
      widgetType: heroType,
      rationale: 'Opening motion hero establishes the visual hook immediately on scroll.',
      imgs: 0,
    },
    {
      title: 'Core Thesis',
      widgetType: 'focus-text',
      rationale: 'Holds the central claim sentence and highlights key words as the reader paces through.',
      imgs: 0,
    },
    {
      title: 'Key Takeaways',
      widgetType: 'grid-chapters',
      rationale: 'Unpinned 12-column editorial overview gives readers a breathable structural anchor.',
      imgs: 0,
    },
    {
      title: 'Deep Narrative Breakdown',
      widgetType: 'split-scroll',
      rationale: 'Pairs scrolling evidence paragraphs with pinned visual plates.',
      imgs: 3,
    },
    {
      title: 'Visual Highlights',
      widgetType: 'carousel',
      rationale: 'Unpinned horizontal gallery lets readers scan plates before the next pinned scene.',
      imgs: 3,
    },
  ];

  if (doc.numbers.length >= 2) {
    rawCandidates.push({
      title: 'Data Findings',
      widgetType: doc.numbers.length >= 4 ? 'bar-chart' : 'horizontal-bar-chart',
      rationale: 'Source contains quantitative figures; reveals one data finding per scroll step.',
      imgs: 0,
    });
  } else {
    rawCandidates.push({
      title: 'Evidence Cards',
      widgetType: 'stacking-cards',
      rationale: 'No dense numeric table present; stacks qualitative evidence cards cleanly.',
      imgs: 2,
    });
  }

  rawCandidates.push({
    title: 'Methodology & Process',
    widgetType: 'process',
    rationale: 'Unpinned process steps create a breather between data/map scenes.',
    imgs: 0,
  });

  if (doc.places.length >= 3) {
    rawCandidates.push({
      title: 'Geographic Footprint',
      widgetType: 'interactive-map',
      rationale: `Source mentions ${doc.places.length} locations (>= 3 threshold), justifying an interactive map.`,
      imgs: 0,
    });
  } else if (doc.hasTimelineDates) {
    rawCandidates.push({
      title: 'Chronology',
      widgetType: 'timeline',
      rationale: 'Source references multi-year dates; timeline maps events chronologically.',
      imgs: 2,
    });
  } else {
    rawCandidates.push({
      title: 'Key Perspectives',
      widgetType: 'expanding-strip',
      rationale: 'Interactive strip lets readers explore perspectives without another heavy pin.',
      imgs: 3,
    });
  }

  rawCandidates.push({
    title: 'Questions & Sources',
    widgetType: 'faq-accordion',
    rationale: 'Accessible closing accordion captures methodology notes and next steps.',
    imgs: 0,
  });

  // Enforce invariant: never two adjacent pinned widgets without a breather
  const balanced: typeof rawCandidates = [];
  const breathers: WidgetType[] = ['carousel', 'process', 'grid-chapters', 'faq-cards'];
  let bIdx = 0;

  for (const item of rawCandidates) {
    const def = WIDGET_MAP[item.widgetType];
    const prev = balanced[balanced.length - 1];
    const prevPinned = prev ? WIDGET_MAP[prev.widgetType].isPinned : false;
    if (prevPinned && def.isPinned && balanced.length < 9) {
      const breatherType = breathers[bIdx++ % breathers.length];
      balanced.push({
        title: 'Editorial Transition',
        widgetType: breatherType,
        rationale: 'Breather section inserted to prevent back-to-back pinned scroll traps.',
        imgs: breatherType === 'carousel' ? 2 : 0,
      });
    }
    balanced.push(item);
    if (balanced.length >= 10) break;
  }

  const scenes: PlannedScene[] = balanced.map((c, idx) => {
    const def = WIDGET_MAP[c.widgetType];
    const blockStart = idx % Math.max(1, doc.blocks.length);
    const blockIds = [doc.blocks[blockStart]?.id, doc.blocks[(blockStart + 1) % doc.blocks.length]?.id].filter(
      Boolean,
    ) as string[];
    return {
      id: `scene-${idx + 1}`,
      title: c.title,
      widgetType: c.widgetType,
      rationale: c.rationale,
      sourceBlockIds: Array.from(new Set(blockIds)),
      isPinned: def.isPinned,
      needsGeneratedImages: c.imgs,
    };
  });

  // Enforce 48–72 credit economics: hero (20) + base assembly (16) + images (4 each), clamped to [48, 72]
  const totalImages = scenes.reduce((acc, s) => acc + s.needsGeneratedImages, 0);
  const rawEstimate = CREDIT_COSTS.heroVideo + 16 + totalImages * CREDIT_COSTS.image;
  const estimatedCredits = Math.max(
    CREDIT_COSTS.storyGenerationMin,
    Math.min(CREDIT_COSTS.storyGenerationMax, rawEstimate),
  );

  return {
    planId,
    title: doc.title,
    heroType,
    scenes,
    estimatedCredits,
    maxReserveCredits: CREDIT_COSTS.storyGenerationMax,
  };
}

/**
 * Stage 3 — Build one section grounded in SourceDocument blocks.
 */
export function buildSceneSection(scene: PlannedScene, doc: SourceDocument, idx: number): Section {
  const def = WIDGET_MAP[scene.widgetType] ?? WIDGET_MAP['stacking-cards'];
  const props: Record<string, unknown> = structuredClone(def.defaultProps);
  const blockTexts = scene.sourceBlockIds
    .map((id) => doc.blocks.find((b) => b.id === id)?.text)
    .filter(Boolean) as string[];
  const snippet = blockTexts[0] || doc.summary;
  const img = (offset: number) => doc.images[(idx + offset) % doc.images.length] || SAMPLE_IMG_1;

  if ('heading' in props) props.heading = idx === 0 ? doc.title : scene.title;
  if ('subheading' in props) props.subheading = snippet.slice(0, 220);

  if (scene.widgetType === 'scroll-video') {
    props.framesPath = SAMPLE_ROCKET_FRAMES_PATH;
    props.framesCount = 230;
    props.framesExtension = 'jpg';
    props.posterUrl = img(0);
  } else if (scene.widgetType === 'video-background') {
    props.posterUrl = img(0);
    if (doc.ctaLabel) props.ctaLabel = doc.ctaLabel;
    if (doc.ctaUrl) props.ctaUrl = doc.ctaUrl;
  } else if (scene.widgetType === 'focus-text') {
    props.sentence = doc.summary.slice(0, 240) || doc.title;
  } else if (scene.widgetType === 'bar-chart' || scene.widgetType === 'horizontal-bar-chart') {
    if (doc.numbers.length > 0) {
      props.data = doc.numbers.map((n) => ({
        label: n.label,
        value: n.value,
        note: n.note || `${n.label}: ${n.value}${n.unit || ''}`,
      }));
      props.unitSuffix = doc.numbers[0]?.unit || '';
    }
  } else if (scene.widgetType === 'interactive-map' && doc.places.length >= 3) {
    props.locations = doc.places;
  } else if (scene.widgetType === 'split-scroll') {
    props.steps = doc.blocks.slice(0, 3).map((b, bi) => ({
      title: `Insight ${bi + 1}`,
      body: b.text.slice(0, 420),
      imageUrl: img(bi),
      caption: `Source ${b.id}`,
    }));
    if ((props.steps as unknown[]).length < 2) props.steps = def.defaultProps.steps;
  } else if (scene.widgetType === 'grid-chapters') {
    props.chapters = doc.blocks.slice(0, 3).map((b, bi) => ({
      number: `0${bi + 1}`,
      title: `Chapter ${bi + 1}`,
      summary: b.text.slice(0, 320),
      tag: b.kind,
    }));
    if ((props.chapters as unknown[]).length < 2) props.chapters = def.defaultProps.chapters;
  } else if (scene.widgetType === 'stacking-cards') {
    props.cards = doc.blocks.slice(0, 3).map((b, bi) => ({
      kicker: `0${bi + 1} / Finding`,
      title: `Key Point ${bi + 1}`,
      body: b.text.slice(0, 360),
      imageUrl: img(bi),
    }));
    if ((props.cards as unknown[]).length < 2) props.cards = def.defaultProps.cards;
  }

  return {
    id: `sec-${idx + 1}`,
    origin: 'ai',
    sourceBlockIds: scene.sourceBlockIds,
    widget: {
      schemaVersion: def.schemaVersion,
      type: def.type,
      props,
    },
  };
}

/**
 * Stage 4 — Assemble final Page (with graceful hero fallback if hero video failed).
 */
export function assembleGeneratedPage(
  doc: SourceDocument,
  sections: Section[],
  heroVideoFailed = false,
): Page {
  const baseTokens: DesignTokens = doc.preferredDark ? { ...DEFAULT_DESIGN_TOKENS } : { ...LIGHT_DESIGN_TOKENS };
  if (doc.preferredAccent) baseTokens.accentColor = doc.preferredAccent;

  const finalSections = sections.map((sec, idx) => {
    if (idx === 0 && heroVideoFailed && sec.widget.type === 'scroll-video') {
      return {
        ...sec,
        widget: {
          schemaVersion: 1,
          type: 'video-background' as const,
          props: {
            ...WIDGET_MAP['video-background'].defaultProps,
            heading: doc.title,
            subheading: doc.summary,
            posterUrl: doc.images[0] || SAMPLE_IMG_1,
          },
        },
      };
    }
    return sec;
  });

  return {
    title: doc.title,
    description: doc.summary.slice(0, 160),
    headerLogoUrl: doc.headerLogoUrl,
    footerText: doc.footerText,
    ctaLabel: doc.ctaLabel,
    ctaUrl: doc.ctaUrl,
    heroVideo: heroVideoFailed
      ? { posterUrl: doc.images[0] || SAMPLE_IMG_1 }
      : { framesPath: SAMPLE_ROCKET_FRAMES_PATH, framesCount: 230, framesExtension: 'jpg', posterUrl: doc.images[0] || SAMPLE_IMG_1 },
    design: baseTokens,
    sections: finalSections,
  };
}
