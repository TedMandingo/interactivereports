import type { JsonSchemaProperty, WidgetJsonSchema } from './types.ts';

export function propStr(
  title: string,
  description: string,
  opts: { default?: string; maxLength?: number; enum?: string[]; format?: JsonSchemaProperty['format'] } = {},
): JsonSchemaProperty {
  return {
    type: 'string',
    title,
    description,
    maxLength: opts.maxLength ?? 500,
    ...(opts.default !== undefined ? { default: opts.default } : {}),
    ...(opts.enum ? { enum: opts.enum } : {}),
    ...(opts.format ? { format: opts.format } : {}),
  };
}

export function propUri(title: string, description: string, defaultUri?: string): JsonSchemaProperty {
  return {
    type: 'string',
    title,
    description: `${description} Must be a public https:// URL or data: URI.`,
    format: 'uri',
    maxLength: 2_000_000,
    ...(defaultUri !== undefined ? { default: defaultUri } : {}),
  };
}

export function propInt(
  title: string,
  description: string,
  opts: { default?: number; minimum?: number; maximum?: number } = {},
): JsonSchemaProperty {
  return {
    type: 'integer',
    title,
    description,
    ...opts,
  };
}

export function propNum(
  title: string,
  description: string,
  opts: { default?: number; minimum?: number; maximum?: number; format?: JsonSchemaProperty['format'] } = {},
): JsonSchemaProperty {
  return {
    type: 'number',
    title,
    description,
    ...opts,
  };
}

export function propBool(title: string, description: string, defaultVal = false): JsonSchemaProperty {
  return {
    type: 'boolean',
    title,
    description,
    default: defaultVal,
  };
}

export function propObjArray(
  title: string,
  description: string,
  required: string[],
  properties: Record<string, JsonSchemaProperty>,
  opts: { minItems?: number; maxItems?: number } = {},
): JsonSchemaProperty {
  return {
    type: 'array',
    title,
    description,
    minItems: opts.minItems ?? 1,
    maxItems: opts.maxItems ?? 24,
    items: {
      type: 'object',
      required,
      properties,
    },
  };
}

export function propStrArray(
  title: string,
  description: string,
  opts: { minItems?: number; maxItems?: number } = {},
): JsonSchemaProperty {
  return {
    type: 'array',
    title,
    description,
    minItems: opts.minItems ?? 1,
    maxItems: opts.maxItems ?? 30,
    items: {
      type: 'string',
      title: 'Item',
      description: 'Text item',
      maxLength: 200,
    },
  };
}

export function buildSchema(
  required: string[],
  properties: Record<string, JsonSchemaProperty>,
): WidgetJsonSchema {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    required,
    additionalProperties: false,
    properties,
  };
}

export const SAMPLE_IMG_1 = 'https://images.scrollcraft.local/sample-1.svg';
export const SAMPLE_IMG_2 = 'https://images.scrollcraft.local/sample-2.svg';
export const SAMPLE_IMG_3 = 'https://images.scrollcraft.local/sample-3.svg';
export const SAMPLE_IMG_4 = 'https://images.scrollcraft.local/sample-4.svg';
export const SAMPLE_ROCKET_FRAMES_PATH = 'https://cdn.scrollcraft.local/app-assets/widgets/rocket-v2/frames/';

export function standardChartProps(defaultTitle: string, extraProps: Record<string, JsonSchemaProperty> = {}) {
  return {
    heading: propStr('Heading', 'Section headline', { default: defaultTitle, maxLength: 160 }),
    subheading: propStr('Subheading', 'One-line finding summary', {
      default: 'Each scroll step introduces one finding.',
      maxLength: 280,
    }),
    locale: propStr('Locale', 'BCP 47 number formatting locale', { default: 'en-US', maxLength: 20 }),
    currencySymbol: propStr('Currency Symbol', 'Optional prefix (e.g. ¥, $, €)', { default: '', maxLength: 8 }),
    unitSuffix: propStr('Unit Suffix', 'Optional suffix (e.g. %, M, t)', { default: '', maxLength: 16 }),
    ...extraProps,
  };
}
