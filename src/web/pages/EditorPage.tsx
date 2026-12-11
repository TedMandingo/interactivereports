import React, { useEffect, useState } from 'react';
import { api } from '../api.ts';
import type { DesignTokens, Page, Section, Story, WidgetDefinition, WidgetType } from '../../core/types.ts';
import { checkTokenContrast, SUPPORTED_FONTS } from '../../core/theme.ts';
import { CREDIT_COSTS } from '../../core/pricing.ts';
import type { ScenePlan } from '../../core/generation.ts';
import { SchemaForm } from '../components/SchemaForm.tsx';

type Props = {
  storyId?: string;
  navigate: (to: string) => void;
  onBalanceChange: (bal: number) => void;
  balance: number;
};

type ViewportMode = 'desktop' | 'tablet' | 'mobile' | 'wp_720';

export function EditorPage({ storyId, navigate, onBalanceChange, balance }: Props) {
  const [stories, setStories] = useState<Story[]>([]);
  const [story, setStory] = useState<Story | null>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [undoStack, setUndoStack] = useState<Page[]>([]);
  const [redoStack, setRedoStack] = useState<Page[]>([]);
  const [selectedSecId, setSelectedSecId] = useState<string>('');
  const [rightTab, setRightTab] = useState<'inspector' | 'design' | 'versions'>('inspector');
  const [viewport, setViewport] = useState<ViewportMode>('wp_720');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [widgets, setWidgets] = useState<WidgetDefinition[]>([]);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showGenModal, setShowGenModal] = useState(false);
  const [publishSlug, setPublishSlug] = useState('');

  // AI Generation 4-stage modal state
  const [genMode, setGenMode] = useState<'prompt' | 'url' | 'upload'>('prompt');
  const [genTitle, setGenTitle] = useState('');
  const [genDesc, setGenDesc] = useState('');
  const [genData, setGenData] = useState('');
  const [genUrl, setGenUrl] = useState('');
  const [genUploadText, setGenUploadText] = useState('');
  const [genJobId, setGenJobId] = useState<string | null>(null);
  const [scenePlan, setScenePlan] = useState<ScenePlan | null>(null);
  const [genBusy, setGenBusy] = useState(false);

  useEffect(() => {
    api.getWidgets().then((d) => setWidgets(d.widgets));
    api.listStories().then((d) => setStories(d.stories));

    const pendingRaw = localStorage.getItem('scrollcraft_pending_brief');
    if (pendingRaw) {
      localStorage.removeItem('scrollcraft_pending_brief');
      try {
        const p = JSON.parse(pendingRaw) as { title?: string; description?: string; datasetLine?: string; sourceUrl?: string };
        setGenTitle(p.title || '');
        setGenDesc(p.description || '');
        setGenData(p.datasetLine || '');
        setGenUrl(p.sourceUrl || '');
        setShowGenModal(true);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    if (!storyId) return;
    api
      .getStory(storyId)
      .then((d) => {
        setStory(d.story);
        setPage(d.story.page);
        setSelectedSecId(d.story.page.sections[0]?.id || '');
        setPublishSlug(d.story.slug || d.story.page.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
        setUndoStack([]);
        setRedoStack([]);
      })
      .catch((e) => setErrorMsg(e instanceof Error ? e.message : 'Failed to load story'));
  }, [storyId]);

  useEffect(() => {
    if (!story || !page) return;
    const t = setTimeout(() => {
      api
        .renderStory(story.id, page)
        .then((r) => setPreviewHtml(r.html))
        .catch((e) => setErrorMsg(e instanceof Error ? e.message : 'Render error'));
    }, 180);
    return () => clearTimeout(t);
  }, [story?.id, page]);

  // Autosave debounced
  useEffect(() => {
    if (!story || !page || saveState !== 'saving') return;
    const t = setTimeout(() => {
      api
        .updateStory(story.id, page)
        .then((res) => {
          setStory(res.story);
          setSaveState('saved');
          setErrorMsg(null);
        })
        .catch((e) => {
          setSaveState('error');
          setErrorMsg(e instanceof Error ? e.message : 'Validation failed');
        });
    }, 450);
    return () => clearTimeout(t);
  }, [page, saveState, story?.id]);

  const commitPage = (nextPage: Page) => {
    if (page) {
      setUndoStack((u) => [...u.slice(-24), page]);
      setRedoStack([]);
    }
    setPage(nextPage);
    setSaveState('saving');
  };

  const undo = () => {
    if (!undoStack.length || !page) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, page]);
    setPage(prev);
    setSaveState('saving');
  };

  const redo = () => {
    if (!redoStack.length || !page) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, page]);
    setPage(next);
    setSaveState('saving');
  };

  // Workspace Dashboard when no storyId is selected (Image 2 pill sidebar + bento grid)
  if (!storyId || !story || !page) {
    return (
      <div className="container">
        <div className="workspace-shell">
          <aside className="workspace-rail">
            <div style={{ padding: '0.4rem 0.65rem 0.75rem', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Workspace</div>
              <div className="muted" style={{ fontSize: '0.76rem' }}>{balance} credits available</div>
            </div>
            <button className="rail-item active" onClick={() => navigate('/app')}>Stories ({stories.length})</button>
            <button className="rail-item" onClick={() => navigate('/templates')}>Templates (151)</button>
            <button className="rail-item" onClick={() => navigate('/widgets/scroll-video')}>Widget Playground</button>
            <button className="rail-item" onClick={() => navigate('/settings?tab=billing')}>Billing &amp; Credits</button>
            <button className="rail-item" onClick={() => navigate('/settings?tab=integrations')}>MCP &amp; API Keys</button>
            <button className="rail-item" onClick={() => navigate('/settings?tab=domains')}>Domains</button>
          </aside>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <h1 style={{ margin: '0 0 0.2rem' }}>Your Stories</h1>
                <p className="muted" style={{ margin: 0 }}>Manual editing is always free. AI generation spends 48–72 credits.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.55rem' }}>
                <button className="btn btn-primary" onClick={() => setShowGenModal(true)}>+ New AI Story</button>
                <button
                  className="btn"
                  onClick={async () => {
                    const res = await api.createStory({ templateId: 'data-storytelling-flagship' });
                    navigate(`/editor/${res.story.id}`);
                  }}
                >
                  + Blank Story
                </button>
              </div>
            </div>

            <div className="grid-3">
              {stories.map((st) => (
                <div key={st.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.8rem' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span className="pill">{st.status}</span>
                      <span className="muted" style={{ fontSize: '0.75rem' }}>{st.origin}</span>
                    </div>
                    <h3 style={{ margin: '0.6rem 0 0.2rem' }}>{st.page.title}</h3>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>{st.page.sections.length} sections</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-sm btn-primary" onClick={() => navigate(`/editor/${st.id}`)}>Open Editor</button>
                    {st.status === 'published' && st.slug && (
                      <a className="btn btn-sm" href={`/s/${st.slug}`} target="_blank" rel="noreferrer">View Live</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {showGenModal && renderGenerationModal()}
      </div>
    );
  }

  function renderGenerationModal() {
    return (
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 80, display: 'grid', placeItems: 'center', padding: '1rem' }}>
        <div className="card" style={{ width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto', display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>AI Story Generator (4 Stages)</h2>
            <button className="btn btn-sm" onClick={() => { setShowGenModal(false); setScenePlan(null); }}>Close</button>
          </div>

          {!scenePlan ? (
            <>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button className={`btn btn-sm ${genMode === 'prompt' ? 'btn-primary' : ''}`} onClick={() => setGenMode('prompt')}>Prompt</button>
                <button className={`btn btn-sm ${genMode === 'url' ? 'btn-primary' : ''}`} onClick={() => setGenMode('url')}>Paste URL</button>
                <button className={`btn btn-sm ${genMode === 'upload' ? 'btn-primary' : ''}`} onClick={() => setGenMode('upload')}>Upload CSV / Doc</button>
              </div>
              <div>
                <label className="label">Story Title</label>
                <input className="input" value={genTitle} onChange={(e) => setGenTitle(e.target.value)} placeholder="e.g. 2026 Clean Energy Report" />
              </div>
              {genMode === 'prompt' && (
                <>
                  <div>
                    <label className="label">What it’s about</label>
                    <textarea className="textarea" rows={3} value={genDesc} onChange={(e) => setGenDesc(e.target.value)} placeholder="Summarize the core narrative, locations, or years..." />
                  </div>
                  <div>
                    <label className="label">Dataset / figures (optional)</label>
                    <input className="input" value={genData} onChange={(e) => setGenData(e.target.value)} placeholder="e.g. Solar: 420 GW, Wind: 310 GW, Hydro: 185 GW" />
                  </div>
                </>
              )}
              {genMode === 'url' && (
                <div>
                  <label className="label">Source URL (article, blog post, or Shorthand story)</label>
                  <input className="input" value={genUrl} onChange={(e) => setGenUrl(e.target.value)} placeholder="https://example.com/story" />
                </div>
              )}
              {genMode === 'upload' && (
                <div>
                  <label className="label">Paste CSV or PDF/Word text extract (or pick file)</label>
                  <input
                    type="file"
                    accept=".csv,.txt,.md"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      f.text().then((txt) => setGenUploadText(txt));
                    }}
                  />
                  <textarea className="textarea" rows={5} value={genUploadText} onChange={(e) => setGenUploadText(e.target.value)} placeholder="Region,Output\nNorth,420\nSouth,310" />
                </div>
              )}
              <button
                className="btn btn-primary"
                disabled={genBusy}
                onClick={async () => {
                  setGenBusy(true);
                  try {
                    const res = await api.planGeneration({
                      brief: { title: genTitle || 'New Scroll Story', description: genDesc || 'Interactive data narrative.', datasetLine: genData },
                      ...(genMode === 'url' && genUrl ? { sourceUrl: genUrl } : {}),
                      ...(genMode === 'upload' && genUploadText ? { upload: { filename: 'upload.csv', mimeType: 'text/csv', contentText: genUploadText } } : {}),
                    });
                    setGenJobId(res.job.id);
                    if (res.job.scenePlan) setScenePlan(res.job.scenePlan);
                  } finally {
                    setGenBusy(false);
                  }
                }}
              >
                {genBusy ? 'Ingesting & Planning...' : 'Stage 1-2: Generate Editable Scene Plan (Free)'}
              </button>
            </>
          ) : (
            <>
              <div className="warn-box">
                <strong>Inspect &amp; edit your Scene Plan before building:</strong> reorder cards, swap widgets, or remove scenes. Building reserves up to {scenePlan.maxReserveCredits} credits (estimated {scenePlan.estimatedCredits} credits; you have {balance}).
              </div>
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {scenePlan.scenes.map((sc, idx) => (
                  <div key={sc.id} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '0.75rem', display: 'grid', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>{idx + 1}. {sc.title}</strong>
                      <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '0.2rem 0.5rem' }}
                          value={sc.widgetType}
                          onChange={(e) => {
                            const next = { ...scenePlan, scenes: [...scenePlan.scenes] };
                            next.scenes[idx] = { ...sc, widgetType: e.target.value as WidgetType };
                            setScenePlan(next);
                          }}
                        >
                          {widgets.filter((w) => !w.editorOnly).map((w) => (
                            <option key={w.type} value={w.type}>{w.name}</option>
                          ))}
                        </select>
                        <button
                          className="btn btn-sm"
                          disabled={idx === 0}
                          onClick={() => {
                            const copy = [...scenePlan.scenes];
                            [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                            setScenePlan({ ...scenePlan, scenes: copy });
                          }}
                        >&#8593;</button>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={scenePlan.scenes.length <= 3}
                          onClick={() => setScenePlan({ ...scenePlan, scenes: scenePlan.scenes.filter((_, i) => i !== idx) })}
                        >x</button>
                      </div>
                    </div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>{sc.rationale}</div>
                  </div>
                ))}
              </div>
              {balance < CREDIT_COSTS.storyGenerationMin ? (
                <div className="err-box">
                  You need {CREDIT_COSTS.storyGenerationMin - balance} more credits to build this story. <button className="btn btn-sm btn-primary" onClick={() => navigate('/settings?tab=billing')}>Upgrade Plan</button>
                </div>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={genBusy}
                  onClick={async () => {
                    if (!genJobId) return;
                    setGenBusy(true);
                    try {
                      const res = await api.buildGeneration(genJobId, scenePlan);
                      onBalanceChange(res.balance);
                      setShowGenModal(false);
                      setScenePlan(null);
                      navigate(`/editor/${res.story.id}`);
                    } catch (e) {
                      setErrorMsg(e instanceof Error ? e.message : 'Build failed');
                    } finally {
                      setGenBusy(false);
                    }
                  }}
                >
                  {genBusy ? 'Building scenes & hero...' : `Stage 3-4: Build Story (~${scenePlan.estimatedCredits} credits)`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  const selectedSec = page.sections.find((s) => s.id === selectedSecId) ?? page.sections[0];
  const selectedDef = selectedSec ? widgets.find((w) => w.type === selectedSec.widget.type) : undefined;
  const contrast = checkTokenContrast(page.design);
  const frameWidth = viewport === 'mobile' ? 360 : viewport === 'tablet' ? 768 : '100%';
  const frameHeight = viewport === 'wp_720' ? 720 : '100%';

  return (
    <div>
      {/* Editor Top Toolbar */}
      <div className="editor-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-sm" onClick={() => navigate('/app')}>&#8592; Stories</button>
          <input
            className="input"
            style={{ width: 230, fontWeight: 700 }}
            value={page.title}
            onChange={(e) => commitPage({ ...page, title: e.target.value })}
          />
          <span className="pill">{saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Error' : 'Saved'}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <button className="btn btn-sm" onClick={undo} disabled={!undoStack.length}>Undo</button>
          <button className="btn btn-sm" onClick={redo} disabled={!redoStack.length}>Redo</button>
          <button className={`btn btn-sm ${viewport === 'desktop' ? 'btn-primary' : ''}`} onClick={() => setViewport('desktop')}>Desktop</button>
          <button className={`btn btn-sm ${viewport === 'tablet' ? 'btn-primary' : ''}`} onClick={() => setViewport('tablet')}>Tablet</button>
          <button className={`btn btn-sm ${viewport === 'mobile' ? 'btn-primary' : ''}`} onClick={() => setViewport('mobile')}>360px</button>
          <button className={`btn btn-sm ${viewport === 'wp_720' ? 'btn-primary' : ''}`} onClick={() => setViewport('wp_720')}>720px WP</button>
          <button className="btn btn-sm" onClick={() => setShowGenModal(true)}>AI Plan</button>
          <button className="btn btn-sm btn-primary" onClick={() => setShowPublishModal(true)}>Publish / Export</button>
        </div>
      </div>

      {/* 3-Pane Editor Layout */}
      <div className="editor-shell">
        {/* Left: Section Outline */}
        <aside className="editor-pane">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <strong style={{ fontSize: '0.88rem' }}>Outline ({page.sections.length})</strong>
            <button className="btn btn-sm btn-primary" onClick={() => setShowAddModal(true)}>+ Section</button>
          </div>
          <div style={{ display: 'grid', gap: '0.45rem' }}>
            {page.sections.map((sec, idx) => {
              const def = widgets.find((w) => w.type === sec.widget.type);
              const active = sec.id === selectedSec?.id;
              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedSecId(sec.id)}
                  style={{
                    padding: '0.6rem',
                    borderRadius: 10,
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--bg)',
                    cursor: 'pointer',
                    opacity: sec.hidden ? 0.5 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                    <strong style={{ fontSize: '0.82rem' }}>{idx + 1}. {def?.name || sec.widget.type}</strong>
                    {def?.editorOnly && <span className="pill" style={{ fontSize: '0.65rem' }}>Editor-only</span>}
                  </div>
                  <div className="muted" style={{ fontSize: '0.74rem', marginTop: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {String(sec.widget.props.heading || sec.widget.props.sentence || sec.widget.props.productTitle || sec.id)}
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.4rem' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      className="btn btn-sm"
                      disabled={idx === 0}
                      onClick={() => {
                        const copy = [...page.sections];
                        [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                        commitPage({ ...page, sections: copy });
                      }}
                    >&#8593;</button>
                    <button
                      className="btn btn-sm"
                      disabled={idx === page.sections.length - 1}
                      onClick={() => {
                        const copy = [...page.sections];
                        [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                        commitPage({ ...page, sections: copy });
                      }}
                    >&#8595;</button>
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        const copy = page.sections.map((s) => (s.id === sec.id ? { ...s, hidden: !s.hidden } : s));
                        commitPage({ ...page, sections: copy });
                      }}
                    >{sec.hidden ? 'Show' : 'Hide'}</button>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={page.sections.length <= 1}
                      onClick={() => commitPage({ ...page, sections: page.sections.filter((s) => s.id !== sec.id) })}
                    >x</button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center: Live Canvas */}
        <section className="editor-canvas-wrap">
          {selectedSec && typeof selectedSec.widget.props.heading === 'string' && (
            <div style={{ padding: '0.45rem 0.9rem', background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span className="muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>Inline Heading:</span>
              <input
                className="input"
                value={String(selectedSec.widget.props.heading)}
                onChange={(e) => {
                  const nextSecs = page.sections.map((s) =>
                    s.id === selectedSec.id ? { ...s, widget: { ...s.widget, props: { ...s.widget.props, heading: e.target.value } } } : s,
                  );
                  commitPage({ ...page, sections: nextSecs });
                }}
              />
            </div>
          )}
          <div className="editor-viewport">
            <iframe
              title="Story Canvas"
              srcDoc={previewHtml}
              style={{
                width: frameWidth,
                height: frameHeight,
                minHeight: 540,
                border: '1px solid var(--border)',
                borderRadius: 12,
                background: page.design.backgroundColor,
              }}
            />
          </div>
        </section>

        {/* Right: Schema-Driven Inspector, Design Tokens & Versions */}
        <aside className="editor-pane right">
          <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.9rem' }}>
            <button className={`btn btn-sm ${rightTab === 'inspector' ? 'btn-primary' : ''}`} onClick={() => setRightTab('inspector')}>Inspector</button>
            <button className={`btn btn-sm ${rightTab === 'design' ? 'btn-primary' : ''}`} onClick={() => setRightTab('design')}>Tokens</button>
            <button className={`btn btn-sm ${rightTab === 'versions' ? 'btn-primary' : ''}`} onClick={() => setRightTab('versions')}>History</button>
          </div>

          {errorMsg && <div className="err-box" style={{ marginBottom: '0.8rem' }}>{errorMsg}</div>}

          {rightTab === 'inspector' && selectedSec && selectedDef && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div style={{ background: 'var(--bg)', padding: '0.7rem', borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginBottom: '0.45rem' }}>
                  AI Section Actions (4 credits · Balance: {balance})
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {(['rewrite', 'shorten', 'tone'] as const).map((act) => (
                    <button
                      key={act}
                      className="btn btn-sm"
                      disabled={balance < CREDIT_COSTS.aiRewrite}
                      onClick={async () => {
                        const res = await api.aiAction(story.id, selectedSec.id, act);
                        onBalanceChange(res.balance);
                        setStory(res.story);
                        commitPage(res.story.page);
                      }}
                    >
                      {act} (-4)
                    </button>
                  ))}
                </div>
              </div>

              <SchemaForm
                schema={selectedDef.schema}
                propsValue={selectedSec.widget.props}
                onChange={(nextProps) => {
                  const nextSecs = page.sections.map((s) =>
                    s.id === selectedSec.id ? { ...s, widget: { ...s.widget, props: nextProps } } : s,
                  );
                  commitPage({ ...page, sections: nextSecs });
                }}
              />
            </div>
          )}

          {rightTab === 'design' && (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {contrast.warnings.map((w) => (
                <div key={w} className="warn-box">{w}</div>
              ))}
              <div>
                <label className="label">Accent Color</label>
                <input
                  type="color"
                  value={page.design.accentColor}
                  onChange={(e) => commitPage({ ...page, design: { ...page.design, accentColor: e.target.value } })}
                />
              </div>
              <div>
                <label className="label">Background Color</label>
                <input
                  type="color"
                  value={page.design.backgroundColor}
                  onChange={(e) => commitPage({ ...page, design: { ...page.design, backgroundColor: e.target.value } })}
                />
              </div>
              <div>
                <label className="label">Text Color</label>
                <input
                  type="color"
                  value={page.design.textColor}
                  onChange={(e) => commitPage({ ...page, design: { ...page.design, textColor: e.target.value } })}
                />
              </div>
              <div>
                <label className="label">Heading Font</label>
                <select
                  className="select"
                  value={page.design.headingFont}
                  onChange={(e) => commitPage({ ...page, design: { ...page.design, headingFont: e.target.value } })}
                >
                  {SUPPORTED_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Body Font</label>
                <select
                  className="select"
                  value={page.design.bodyFont}
                  onChange={(e) => commitPage({ ...page, design: { ...page.design, bodyFont: e.target.value } })}
                >
                  {SUPPORTED_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Header Logo URL (optional)</label>
                <input
                  className="input"
                  value={page.headerLogoUrl || ''}
                  onChange={(e) => commitPage({ ...page, headerLogoUrl: e.target.value || undefined })}
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="label">Footer Text (optional)</label>
                <input
                  className="input"
                  value={page.footerText || ''}
                  onChange={(e) => commitPage({ ...page, footerText: e.target.value || undefined })}
                  placeholder="© 2026 Editorial Team"
                />
              </div>
              <button
                className="btn btn-sm"
                onClick={() => {
                  const nextDesign: DesignTokens = {
                    accentColor: '#0ea5e9',
                    backgroundColor: '#0f172a',
                    textColor: '#f8fafc',
                    headingFont: 'Space Grotesk',
                    bodyFont: 'Inter',
                  };
                  commitPage({ ...page, design: nextDesign });
                }}
              >
                Match Brand Preset (High-Contrast Slate)
              </button>
            </div>
          )}

          {rightTab === 'versions' && (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <button
                className="btn btn-sm btn-primary"
                onClick={async () => {
                  const res = await api.updateStory(story.id, page, `Checkpoint ${new Date().toLocaleTimeString()}`);
                  setStory(res.story);
                }}
              >
                Save Named Checkpoint
              </button>
              {story.versionHistory.map((chk) => (
                <div key={chk.id} style={{ background: 'var(--bg)', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: '0.82rem' }}>{chk.label}</strong>
                  <div className="muted" style={{ fontSize: '0.74rem' }}>{chk.createdAt}</div>
                  <button className="btn btn-sm" style={{ marginTop: '0.35rem' }} onClick={() => commitPage(chk.page)}>
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Add Section Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 80, display: 'grid', placeItems: 'center', padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 820, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>Add Section ({widgets.length} Widgets)</h2>
              <button className="btn btn-sm" onClick={() => setShowAddModal(false)}>Close</button>
            </div>
            <div className="grid-3">
              {widgets.map((w) => (
                <div key={w.type} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '0.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div>
                    <span className="pill">{w.editorOnly ? `editor-only · ${w.type}` : w.group}</span>
                    <div style={{ fontWeight: 700, marginTop: '0.35rem' }}>{w.name}</div>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>{w.summary}</div>
                  </div>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      const newSec: Section = {
                        id: `sec-${Date.now().toString(36)}`,
                        origin: 'manual',
                        widget: { schemaVersion: w.schemaVersion, type: w.type, props: structuredClone(w.defaultProps) },
                      };
                      commitPage({ ...page, sections: [...page.sections, newSec] });
                      setSelectedSecId(newSec.id);
                      setShowAddModal(false);
                    }}
                  >
                    Insert
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Publish & Embed Modal */}
      {showPublishModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 80, display: 'grid', placeItems: 'center', padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 640, display: 'grid', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Publish &amp; Embed</h2>
              <button className="btn btn-sm" onClick={() => setShowPublishModal(false)}>Close</button>
            </div>
            <div>
              <label className="label">Subdomain / Slug</label>
              <input className="input" value={publishSlug} onChange={(e) => setPublishSlug(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  try {
                    const res = await api.publishStory(story.id, publishSlug);
                    setStory(res.story);
                    setErrorMsg(null);
                  } catch (e) {
                    setErrorMsg(e instanceof Error ? e.message : 'Publish failed');
                  }
                }}
              >
                {story.status === 'published' ? 'Push Live Changes' : 'Publish Story'}
              </button>
              {story.status === 'published' && (
                <button
                  className="btn btn-danger"
                  onClick={async () => {
                    const res = await api.unpublishStory(story.id);
                    setStory(res.story);
                  }}
                >
                  Unpublish (Free Live Slot)
                </button>
              )}
              <a className="btn" href={`/api/stories/${story.id}/export.zip`} target="_blank" rel="noreferrer">
                Download .zip (Pro)
              </a>
            </div>
            {story.status === 'published' && story.slug && (
              <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '0.75rem', display: 'grid', gap: '0.5rem', fontSize: '0.82rem' }}>
                <div><strong>Live URL:</strong> <a href={`/s/${story.slug}`} target="_blank" rel="noreferrer">/s/{story.slug}</a></div>
                <div><strong>WordPress Shortcode:</strong> <code>{`[scrollytelling url="${window.location.origin}/s/${story.slug}" mode="inline" height="720"]`}</code></div>
                <div><strong>oEmbed Discovery:</strong> <code>{`${window.location.origin}/oembed?url=${encodeURIComponent(`${window.location.origin}/s/${story.slug}`)}`}</code></div>
              </div>
            )}
          </div>
        </div>
      )}

      {showGenModal && renderGenerationModal()}
    </div>
  );
}
