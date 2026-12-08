import type { ApiKeyScope, DesignTokens, Page, Section, WidgetType } from '../core/types.ts';
import {
  getWidgetDefinition,
  listMcpWidgets,
  MCP_WIDGET_COUNT,
  PUBLIC_WIDGET_COUNT,
} from '../core/widgets-catalog.ts';
import { DEFAULT_DESIGN_TOKENS } from '../core/theme.ts';
import { validatePage, validateWidgetInstance } from '../core/validation.ts';
import { renderStory, renderWidget } from '../core/render/engine.ts';
import type { AppStore } from './store.ts';

export class TokenBucketRateLimiter {
  private buckets = new Map<string, { tokens: number; updatedAt: number }>();

  public allow(key: string, maxPerMin: number): boolean {
    const now = Date.now();
    const refillRate = maxPerMin / 60_000;
    const b = this.buckets.get(key) ?? { tokens: maxPerMin, updatedAt: now };
    const elapsed = Math.max(0, now - b.updatedAt);
    const nextTokens = Math.min(maxPerMin, b.tokens + elapsed * refillRate);
    if (nextTokens < 1) {
      this.buckets.set(key, { tokens: nextTokens, updatedAt: now });
      return false;
    }
    this.buckets.set(key, { tokens: nextTokens - 1, updatedAt: now });
    return true;
  }
}

export const MCP_TOOL_DEFINITIONS = [
  {
    name: 'search_widgets',
    description: `Find interactive scrollytelling widgets by keyword. Empty query lists all ${MCP_WIDGET_COUNT} MCP-renderable widgets (out of ${PUBLIC_WIDGET_COUNT} public widgets).`,
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Optional keyword filter' } },
    },
  },
  {
    name: 'get_widget',
    description: 'Get widget documentation, full JSON Schema of props, and a ready-to-run example.',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: { slug: { type: 'string' } },
    },
  },
  {
    name: 'render_widget',
    description: 'Render one widget into deterministic self-contained HTML or <iframe srcdoc>. Always free.',
    inputSchema: {
      type: 'object',
      required: ['type', 'props'],
      properties: {
        type: { type: 'string' },
        props: { type: 'object' },
        heading: { type: 'string' },
        subheading: { type: 'string' },
        design: { type: 'object' },
        format: { type: 'string', enum: ['html', 'iframe'] },
        iframeHeight: { type: 'integer', minimum: 200, maximum: 4000 },
        inlineImages: { type: 'boolean' },
      },
    },
  },
  {
    name: 'render_story',
    description: 'Render a multi-section story to one deterministic HTML document without saving anything. Always free.',
    inputSchema: {
      type: 'object',
      required: ['title', 'sections'],
      properties: {
        title: { type: 'string' },
        sections: { type: 'array' },
        design: { type: 'object' },
        inlineImages: { type: 'boolean' },
      },
    },
  },
  {
    name: 'list_stories',
    description: 'List stories in your workspace with publish status and public URL.',
    inputSchema: {
      type: 'object',
      properties: { publishedOnly: { type: 'boolean' } },
    },
  },
  {
    name: 'get_story',
    description: 'Inspect story generation progress, hero-video state, publish status, and section outline. Can wait up to 50s.',
    inputSchema: {
      type: 'object',
      required: ['storyId'],
      properties: {
        storyId: { type: 'string' },
        waitSeconds: { type: 'integer', minimum: 0, maximum: 50 },
      },
    },
  },
  {
    name: 'get_story_embed',
    description: 'Return public URL, iframe embed HTML, oEmbed endpoint, and WordPress shortcode for a story.',
    inputSchema: {
      type: 'object',
      required: ['storyId'],
      properties: {
        storyId: { type: 'string' },
        height: { type: 'integer', minimum: 200, maximum: 4000 },
      },
    },
  },
  {
    name: 'generate_story',
    description: 'Generate a full scroll-driven story from brief, content, or sourceUrl (spends 48-72 credits).',
    inputSchema: {
      type: 'object',
      required: ['brief'],
      properties: {
        brief: { type: 'string' },
        content: { type: 'string' },
        sourceUrl: { type: 'string' },
        idempotencyKey: { type: 'string' },
      },
    },
  },
  {
    name: 'create_story',
    description: 'Save agent-authored structured sections as an editable draft. Rejects raw HTML and editor-only widgets.',
    inputSchema: {
      type: 'object',
      required: ['title', 'sections'],
      properties: {
        title: { type: 'string' },
        sections: { type: 'array' },
        design: { type: 'object' },
        heroVideo: { type: 'object' },
      },
    },
  },
  {
    name: 'update_story',
    description: 'Replace title, sections, design, or heroVideo on a story created via create_story.',
    inputSchema: {
      type: 'object',
      required: ['storyId'],
      properties: {
        storyId: { type: 'string' },
        title: { type: 'string' },
        sections: { type: 'array' },
        design: { type: 'object' },
        heroVideo: { type: 'object' },
      },
    },
  },
  {
    name: 'publish_story',
    description: 'Publish a story to its public slug URL or push updated changes live.',
    inputSchema: {
      type: 'object',
      required: ['storyId'],
      properties: {
        storyId: { type: 'string' },
        slug: { type: 'string' },
        pageTitle: { type: 'string' },
        pageDescription: { type: 'string' },
      },
    },
  },
  {
    name: 'unpublish_story',
    description: 'Return a published story to draft and free the live-story slot.',
    inputSchema: {
      type: 'object',
      required: ['storyId'],
      properties: { storyId: { type: 'string' } },
    },
  },
] as const;

export const MCP_RESOURCES = [
  {
    uri: 'scrollytelling://concepts/scroll-driven-storytelling',
    name: 'Scroll-Driven Storytelling Patterns',
    mimeType: 'text/markdown',
  },
  {
    uri: 'scrollytelling://concepts/embedding',
    name: 'Embedding in Web Pages & WordPress',
    mimeType: 'text/markdown',
  },
];

export function readMcpResource(uri: string): { mimeType: string; text: string } | null {
  if (uri === 'scrollytelling://concepts/scroll-driven-storytelling') {
    return {
      mimeType: 'text/markdown',
      text: `# Scroll-Driven Storytelling Patterns\n\n- Separate **scroll-triggered** (IntersectionObserver offset 0.5, threshold 4px) from **scroll-linked** (rAF progress 0..1).\n- Scrubbed video must use pre-extracted numbered frames painted to \`<canvas>\`, never \`video.currentTime\` on scroll.\n- Never place two pinned widgets back-to-back without an unpinned breather.\n- Every state change needs an inverse on up-scroll.\n`,
    };
  }
  if (uri === 'scrollytelling://concepts/embedding') {
    return {
      mimeType: 'text/markdown',
      text: `# Embedding Guide\n\n- Use \`mode="inline"\` (default height 720px, range 200-4000) or \`mode="card"\` to avoid nested scroll traps.\n- WordPress shortcode: \`[scrollytelling url="..." mode="inline" height="720"]\`.\n- Sandboxed agent previews should call \`render_widget(..., { format: "iframe", inlineImages: true })\`.\n`,
    };
  }
  const m = uri.match(/^scrollytelling:\/\/widgets\/([a-z0-9-]+)$/);
  if (m) {
    const def = getWidgetDefinition(m[1]);
    if (!def || !def.mcpRenderable) return null;
    return {
      mimeType: 'text/markdown',
      text: `# ${def.name} (\`${def.type}\`)\n\n${def.summary}\n\n**Purpose:** ${def.purpose}\n\n**Pinned:** ${def.isPinned}\n\n## Default Props\n\`\`\`json\n${JSON.stringify(def.defaultProps, null, 2)}\n\`\`\`\n`,
    };
  }
  return null;
}

export type McpAuthContext = {
  userId: string;
  workspaceId: string;
  scopes: ApiKeyScope[];
  connectionId: string;
  via: 'api_key' | 'mcp_oauth';
};

export async function handleMcpJsonRpc(
  store: AppStore,
  auth: McpAuthContext,
  rpcBody: Record<string, unknown>,
  baseUrl: string,
): Promise<Record<string, unknown>> {
  const id = (rpcBody.id ?? null) as string | number | null;
  const method = String(rpcBody.method ?? '');
  const params = (rpcBody.params ?? {}) as Record<string, unknown>;

  const ok = (result: unknown) => ({ jsonrpc: '2.0', id, result });
  const rpcErr = (code: number, message: string, data?: Record<string, unknown>) => ({
    jsonrpc: '2.0',
    id,
    error: { code, message, ...(data ? { data } : {}) },
  });

  if (method === 'initialize') {
    return ok({
      protocolVersion: '2025-03-26',
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'scrollcraft-mcp', version: '1.0.0' },
    });
  }

  if (method === 'tools/list') {
    return ok({ tools: MCP_TOOL_DEFINITIONS });
  }

  if (method === 'resources/list') {
    const widgetRes = listMcpWidgets().map((w) => ({
      uri: `scrollytelling://widgets/${w.type}`,
      name: w.name,
      mimeType: 'text/markdown',
    }));
    return ok({ resources: [...MCP_RESOURCES, ...widgetRes] });
  }

  if (method === 'resources/read') {
    const uri = String(params.uri ?? '');
    const res = readMcpResource(uri);
    if (!res) return rpcErr(-32004, 'Resource not found', { code: 'RESOURCE_NOT_FOUND', field: 'uri' });
    return ok({ contents: [{ uri, ...res }] });
  }

  if (method !== 'tools/call') {
    return rpcErr(-32601, `Unsupported method "${method}"`);
  }

  const toolName = String(params.name ?? '');
  const args = (params.arguments ?? {}) as Record<string, unknown>;
  const canWrite = auth.scopes.includes('stories:write');

  const toolError = (code: string, message: string, field?: string) =>
    ok({
      isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error: { code, message, ...(field ? { field } : {}) } }) }],
    });

  const toolJson = (data: unknown) =>
    ok({
      content: [{ type: 'text', text: JSON.stringify(data) }],
    });

  try {
    switch (toolName) {
      case 'search_widgets': {
        const q = String(args.query ?? '').trim().toLowerCase();
        const items = listMcpWidgets()
          .filter(
            (w) =>
              !q ||
              w.type.includes(q) ||
              w.name.toLowerCase().includes(q) ||
              w.summary.toLowerCase().includes(q) ||
              w.purpose.toLowerCase().includes(q),
          )
          .map((w) => ({
            slug: w.type,
            name: w.name,
            group: w.group,
            summary: w.summary,
            purpose: w.purpose,
            isPinned: w.isPinned,
          }));
        return toolJson({ total: items.length, widgets: items });
      }

      case 'get_widget': {
        const slug = String(args.slug ?? '');
        const def = getWidgetDefinition(slug);
        if (!def || !def.mcpRenderable) {
          return toolError('UNKNOWN_WIDGET', `Widget "${slug}" not found in MCP library`, 'slug');
        }
        return toolJson({
          slug: def.type,
          name: def.name,
          group: def.group,
          docs: `${def.summary} ${def.purpose}`,
          capabilities: ['responsive', 'reduced-motion aware', 'lazy-loaded'],
          schema: def.schema,
          example: {
            type: def.type,
            props: def.defaultProps,
            design: DEFAULT_DESIGN_TOKENS,
          },
        });
      }

      case 'render_widget': {
        const type = String(args.type ?? '') as WidgetType;
        const props = { ...((args.props as Record<string, unknown>) ?? {}) };
        if (typeof args.heading === 'string') props.heading = args.heading;
        if (typeof args.subheading === 'string') props.subheading = args.subheading;

        const valid = validateWidgetInstance({ type, props }, { mcpOnly: true, mergeDefaults: true });
        if (!valid.ok) {
          return toolError(valid.issues[0].code, valid.issues[0].message, valid.issues[0].field);
        }
        const design: DesignTokens = { ...DEFAULT_DESIGN_TOKENS, ...((args.design as Partial<DesignTokens>) ?? {}) };
        const html = renderWidget(valid.value, design, {
          format: args.format === 'iframe' ? 'iframe' : 'html',
          iframeHeight: typeof args.iframeHeight === 'number' ? args.iframeHeight : 560,
          inlineImages: Boolean(args.inlineImages),
        });
        return ok({ content: [{ type: 'text', text: html }] });
      }

      case 'render_story': {
        const title = String(args.title ?? '');
        const rawSections = (Array.isArray(args.sections) ? args.sections : []) as Array<{
          id?: string;
          type?: WidgetType;
          props?: Record<string, unknown>;
          widget?: { type: WidgetType; props: Record<string, unknown> };
          theme?: Partial<DesignTokens>;
        }>;
        const sections: Section[] = rawSections.map((s, idx) => ({
          id: s.id || `sec-${idx + 1}`,
          origin: 'mcp',
          mcpCreated: true,
          widget: s.widget ?? { type: s.type as WidgetType, props: s.props ?? {}, theme: s.theme },
        }));
        const page: Page = {
          title,
          design: { ...DEFAULT_DESIGN_TOKENS, ...((args.design as Partial<DesignTokens>) ?? {}) },
          sections,
        };
        const check = validatePage(page, { mcpOnly: true, mergeDefaults: true });
        if (!check.ok) {
          return toolError(check.issues[0].code, check.issues[0].message, check.issues[0].field);
        }
        const html = renderStory(check.value, { inlineImages: Boolean(args.inlineImages) });
        return ok({ content: [{ type: 'text', text: html }] });
      }

      case 'list_stories': {
        const publishedOnly = Boolean(args.publishedOnly);
        const stories = store.listStories(auth.workspaceId, publishedOnly).map((st) => ({
          id: st.id,
          title: st.page.title,
          status: st.status,
          origin: st.origin,
          slug: st.slug ?? null,
          publicUrl: st.status === 'published' && st.slug ? `${baseUrl}/s/${st.slug}` : null,
          updatedAt: st.updatedAt,
        }));
        return toolJson({ stories });
      }

      case 'get_story': {
        const storyId = String(args.storyId ?? '');
        const waitSeconds = Math.min(50, Math.max(0, Number(args.waitSeconds ?? 0)));
        let story = store.getStoryById(storyId);
        if (!story || story.workspaceId !== auth.workspaceId) {
          return toolError('STORY_NOT_FOUND', 'Story not found', 'storyId');
        }
        let job = store.getJobByStoryId(storyId);
        if (waitSeconds > 0 && job && job.stage !== 'done' && job.stage !== 'failed') {
          await new Promise((r) => setTimeout(r, Math.min(waitSeconds, 2) * 100));
          story = store.getStoryById(storyId)!;
          job = store.getJobByStoryId(storyId);
        }
        return toolJson({
          id: story.id,
          title: story.page.title,
          status: story.status,
          origin: story.origin,
          generation: job
            ? {
                stage: job.stage,
                progressDone: job.progressDone,
                progressTotal: job.progressTotal,
                heroVideoState: job.stage === 'done' ? 'ready' : job.stage,
              }
            : null,
          publicUrl: story.status === 'published' && story.slug ? `${baseUrl}/s/${story.slug}` : null,
          editorUrl: `${baseUrl}/editor/${story.id}`,
          outline: story.page.sections.map((s) => ({ id: s.id, type: s.widget.type })),
        });
      }

      case 'get_story_embed': {
        const storyId = String(args.storyId ?? '');
        const height = Math.max(200, Math.min(4000, Number(args.height ?? 720)));
        const story = store.getStoryById(storyId);
        if (!story || story.workspaceId !== auth.workspaceId) {
          return toolError('STORY_NOT_FOUND', 'Story not found', 'storyId');
        }
        const url = story.slug ? `${baseUrl}/s/${story.slug}` : `${baseUrl}/preview/${story.id}`;
        const oembedEndpoint = `${baseUrl}/oembed?url=${encodeURIComponent(url)}`;
        return toolJson({
          url,
          iframe: `<iframe src="${url}" title="${story.page.title.replaceAll('"', '&quot;')}" style="width:100%;height:${height}px;border:0;border-radius:12px;" loading="lazy" allowfullscreen></iframe>`,
          oembedEndpoint,
          wordpressShortcode: `[scrollytelling url="${url}" mode="inline" height="${height}"]`,
        });
      }

      case 'generate_story': {
        if (!canWrite) return toolError('FORBIDDEN_SCOPE', 'Requires "stories:write" scope');
        const briefText = String(args.brief ?? '').trim();
        if (!briefText) return toolError('REQUIRED', 'brief is required', 'brief');
        const job = store.startPlanGeneration({
          workspaceId: auth.workspaceId,
          userId: auth.userId,
          idempotencyKey: typeof args.idempotencyKey === 'string' ? args.idempotencyKey : undefined,
          autoBuild: true,
          input: {
            brief: {
              title: briefText.slice(0, 80),
              description: `${briefText} ${String(args.content ?? '')}`.trim(),
            },
            ...(typeof args.sourceUrl === 'string' ? { sourceUrl: args.sourceUrl } : {}),
          },
        });
        return toolJson({
          jobId: job.id,
          storyId: job.storyId,
          stage: job.stage,
          creditsSettled: job.settledCredits,
          editorUrl: `${baseUrl}/editor/${job.storyId}`,
        });
      }

      case 'create_story': {
        if (!canWrite) return toolError('FORBIDDEN_SCOPE', 'Requires "stories:write" scope');
        const title = String(args.title ?? '');
        const rawSections = (Array.isArray(args.sections) ? args.sections : []) as Array<{
          id?: string;
          type?: WidgetType;
          props?: Record<string, unknown>;
          widget?: { type: WidgetType; props: Record<string, unknown> };
          theme?: Partial<DesignTokens>;
        }>;
        const sections: Section[] = rawSections.map((s, idx) => ({
          id: s.id || `sec-${idx + 1}`,
          origin: 'mcp',
          mcpCreated: true,
          widget: s.widget ?? { type: s.type as WidgetType, props: s.props ?? {}, theme: s.theme },
        }));
        const page: Page = {
          title,
          design: { ...DEFAULT_DESIGN_TOKENS, ...((args.design as Partial<DesignTokens>) ?? {}) },
          ...(args.heroVideo ? { heroVideo: args.heroVideo as Page['heroVideo'] } : {}),
          sections,
        };
        const story = store.createStory({
          workspaceId: auth.workspaceId,
          userId: auth.userId,
          origin: 'mcp_create_story',
          page,
        });
        return toolJson({
          storyId: story.id,
          status: story.status,
          editorUrl: `${baseUrl}/editor/${story.id}`,
          previewUrl: `${baseUrl}/preview/${story.id}`,
        });
      }

      case 'update_story': {
        if (!canWrite) return toolError('FORBIDDEN_SCOPE', 'Requires "stories:write" scope');
        const storyId = String(args.storyId ?? '');
        const existing = store.getStoryById(storyId);
        if (!existing || existing.workspaceId !== auth.workspaceId) {
          return toolError('STORY_NOT_FOUND', 'Story not found', 'storyId');
        }
        const rawSections = args.sections as Array<{
          id?: string;
          type?: WidgetType;
          props?: Record<string, unknown>;
          widget?: { type: WidgetType; props: Record<string, unknown> };
        }> | undefined;
        const nextPage: Page = {
          ...existing.page,
          ...(typeof args.title === 'string' ? { title: args.title } : {}),
          ...(args.design ? { design: { ...existing.page.design, ...(args.design as Partial<DesignTokens>) } } : {}),
          ...(args.heroVideo ? { heroVideo: args.heroVideo as Page['heroVideo'] } : {}),
          ...(rawSections
            ? {
                sections: rawSections.map((s, idx) => ({
                  id: s.id || `sec-${idx + 1}`,
                  origin: 'mcp',
                  mcpCreated: true,
                  widget: s.widget ?? { type: s.type as WidgetType, props: s.props ?? {} },
                })),
              }
            : {}),
        };
        const updated = store.updateStory({
          storyId,
          userId: auth.userId,
          page: nextPage,
          viaMcp: true,
          checkpointLabel: 'MCP update_story',
        });
        return toolJson({
          storyId: updated.id,
          title: updated.page.title,
          updatedAt: updated.updatedAt,
          previewUrl: `${baseUrl}/preview/${updated.id}`,
        });
      }

      case 'publish_story': {
        if (!canWrite) return toolError('FORBIDDEN_SCOPE', 'Requires "stories:write" scope');
        const storyId = String(args.storyId ?? '');
        const story = store.getStoryById(storyId);
        if (!story || story.workspaceId !== auth.workspaceId) {
          return toolError('STORY_NOT_FOUND', 'Story not found', 'storyId');
        }
        const published = store.publishStory({
          storyId,
          userId: auth.userId,
          actorVia: auth.via,
          slug: typeof args.slug === 'string' ? args.slug : undefined,
          pageTitle: typeof args.pageTitle === 'string' ? args.pageTitle : undefined,
          pageDescription: typeof args.pageDescription === 'string' ? args.pageDescription : undefined,
          baseUrl,
        });
        return toolJson({
          storyId: published.id,
          status: published.status,
          slug: published.slug,
          publicUrl: `${baseUrl}/s/${published.slug}`,
        });
      }

      case 'unpublish_story': {
        if (!canWrite) return toolError('FORBIDDEN_SCOPE', 'Requires "stories:write" scope');
        const storyId = String(args.storyId ?? '');
        const story = store.getStoryById(storyId);
        if (!story || story.workspaceId !== auth.workspaceId) {
          return toolError('STORY_NOT_FOUND', 'Story not found', 'storyId');
        }
        const res = store.unpublishStory(storyId, auth.userId, auth.via);
        return toolJson({ storyId: res.id, status: res.status });
      }

      default:
        return toolError('UNKNOWN_TOOL', `Unknown tool "${toolName}"`, 'name');
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Tool error';
    const [code, ...rest] = msg.split(':');
    return toolError(code || 'INTERNAL_ERROR', rest.join(':') || msg);
  }
}
