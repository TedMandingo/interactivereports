import React, { useEffect, useState } from 'react';
import { api, decodeWcfgBrowser, encodeWcfgBrowser } from '../api.ts';
import type { WidgetDefinition, WidgetInstance } from '../../core/types.ts';
import { DEFAULT_DESIGN_TOKENS } from '../../core/theme.ts';
import { SchemaForm } from '../components/SchemaForm.tsx';

type Props = {
  slug: string;
  navigate: (to: string) => void;
  onTryInEditor: (wcfg: string) => void;
};

export function PlaygroundPage({ slug, navigate, onTryInEditor }: Props) {
  const [widgets, setWidgets] = useState<WidgetDefinition[]>([]);
  const [activeDef, setActiveDef] = useState<WidgetDefinition | null>(null);
  const [instance, setInstance] = useState<WidgetInstance | null>(null);
  const [tab, setTab] = useState<'content' | 'style'>('content');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wcfgParam = params.get('wcfg') || undefined;
    api.getWidgets(wcfgParam).then((data) => {
      const pub = data.widgets.filter((w) => !w.editorOnly);
      setWidgets(pub);
      const found = pub.find((w) => w.type === slug) ?? pub[0];
      setActiveDef(found);

      if (wcfgParam) {
        const dec = decodeWcfgBrowser(wcfgParam);
        if (dec && dec.type === found.type) {
          setInstance({
            schemaVersion: found.schemaVersion,
            type: found.type,
            props: { ...found.defaultProps, ...dec.props },
            theme: dec.theme ?? found.defaultTheme ?? {},
          });
          return;
        }
      }
      setInstance({
        schemaVersion: found.schemaVersion,
        type: found.type,
        props: structuredClone(found.defaultProps),
        theme: found.defaultTheme ? { ...found.defaultTheme } : {},
      });
    });
  }, [slug]);

  useEffect(() => {
    if (!instance) return;
    setError(null);
    const timer = setTimeout(() => {
      api
        .renderWidget({
          instance,
          design: { ...DEFAULT_DESIGN_TOKENS, ...(instance.theme ?? {}) },
          inlineImages: false,
        })
        .then((res) => setPreviewHtml(res.html))
        .catch((err) => setError(err instanceof Error ? err.message : 'Render error'));
    }, 120);
    return () => clearTimeout(timer);
  }, [instance]);

  if (!activeDef || !instance) {
    return <div className="container">Loading widget playground...</div>;
  }

  const wcfg = encodeWcfgBrowser(instance);
  const accent = instance.theme?.accentColor || DEFAULT_DESIGN_TOKENS.accentColor;
  const bg = instance.theme?.backgroundColor || DEFAULT_DESIGN_TOKENS.backgroundColor;
  const text = instance.theme?.textColor || DEFAULT_DESIGN_TOKENS.textColor;

  const copyText = (label: string, txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopied(label);
    setTimeout(() => setCopied(null), 1800);
  };

  const downloadHtml = () => {
    const blob = new Blob([previewHtml], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${activeDef.type}.html`;
    a.click();
  };

  const iframeSnippet = `<iframe srcdoc="${previewHtml.replaceAll('"', '&quot;')}" style="width:100%;height:720px;border:0;border-radius:12px;" loading="lazy"></iframe>`;
  const mcpSnippet = JSON.stringify({ tool: 'render_widget', arguments: { type: instance.type, props: instance.props, format: 'iframe', inlineImages: true } }, null, 2);

  return (
    <div className="container" style={{ maxWidth: 1400 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div>
          <span className="pill">Free Widget Playground · {activeDef.group}</span>
          <h1 style={{ margin: '0.35rem 0 0' }}>{activeDef.name}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {activeDef.summary} Changes preview live using the exact same engine that renders published stories.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 220 }}
            value={activeDef.type}
            onChange={(e) => navigate(`/widgets/${e.target.value}`)}
          >
            {widgets.map((w) => (
              <option key={w.type} value={w.type}>{w.name} ({w.group})</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => onTryInEditor(wcfg)}>
            Try &amp; customize in Editor
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left Controls */}
        <div className="card" style={{ display: 'grid', gap: '1rem', maxHeight: '80vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button className={`btn btn-sm ${tab === 'content' ? 'btn-primary' : ''}`} onClick={() => setTab('content')}>Content</button>
            <button className={`btn btn-sm ${tab === 'style' ? 'btn-primary' : ''}`} onClick={() => setTab('style')}>Style</button>
            <button
              className="btn btn-sm"
              onClick={() => window.history.replaceState(null, '', `/widgets/${activeDef.type}?wcfg=${wcfg}`)}
              title="Sync state to ?wcfg= URL parameter"
            >
              Share URL (wcfg)
            </button>
          </div>

          {activeDef.creditNote && <div className="warn-box">{activeDef.creditNote}</div>}

          {tab === 'content' ? (
            <>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                No asset ready? Sample media is preloaded so the widget works immediately — swap any URL below.
              </div>
              <SchemaForm
                schema={activeDef.schema}
                propsValue={instance.props}
                validationError={error}
                onChange={(nextProps) => setInstance({ ...instance, props: nextProps })}
              />
            </>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <label className="label">Accent Color</label>
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setInstance({ ...instance, theme: { ...instance.theme, accentColor: e.target.value } })}
                />
                <span className="muted" style={{ marginLeft: '0.5rem', fontSize: '0.84rem' }}>{accent}</span>
              </div>
              <div>
                <label className="label">Background Color</label>
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => setInstance({ ...instance, theme: { ...instance.theme, backgroundColor: e.target.value } })}
                />
                <span className="muted" style={{ marginLeft: '0.5rem', fontSize: '0.84rem' }}>{bg}</span>
              </div>
              <div>
                <label className="label">Text Color</label>
                <input
                  type="color"
                  value={text}
                  onChange={(e) => setInstance({ ...instance, theme: { ...instance.theme, textColor: e.target.value } })}
                />
                <span className="muted" style={{ marginLeft: '0.5rem', fontSize: '0.84rem' }}>{text}</span>
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => copyText('HTML', previewHtml)}>Copy HTML</button>
              <button className="btn btn-sm" onClick={() => copyText('Iframe', iframeSnippet)}>Copy Iframe</button>
              <button className="btn btn-sm" onClick={downloadHtml}>Download .html</button>
              <button className="btn btn-sm" onClick={() => copyText('MCP', mcpSnippet)}>Use via MCP</button>
            </div>
            {copied && <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Copied {copied} to clipboard!</span>}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '0.6rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
            <span>Live Engine Preview (720px iframe height)</span>
            <span className="muted">wcfg length: {wcfg.length} chars</span>
          </div>
          <iframe
            title={`${activeDef.name} preview`}
            srcDoc={previewHtml}
            style={{ width: '100%', height: 720, border: 0, display: 'block' }}
          />
        </div>
      </div>
    </div>
  );
}
