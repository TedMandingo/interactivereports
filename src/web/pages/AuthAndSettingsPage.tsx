import React, { useEffect, useState } from 'react';
import { api, setSessionToken } from '../api.ts';

type AuthProps = {
  initialMode?: 'login' | 'register';
  navigate: (to: string) => void;
  onAuthed: () => void;
};

export function LoginWall({ initialMode = 'login', navigate, onAuthed }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('demo@scrollcraft.app');
  const [password, setPassword] = useState('demo-password-123');
  const [name, setName] = useState('Creator');
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = mode === 'login' ? await api.login(email, password) : await api.register(email, name, password);
      setSessionToken(res.token);
      onAuthed();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    navigate(next === 'register' ? '/auth/register' : '/auth/login');
  };

  return (
    <div className="auth-wall">
      <div className="auth-brand" onClick={() => navigate('/')}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 2L20 7V17L12 22L4 17V7L12 2Z" fill="#ffffff" />
          <path d="M12 7L16.5 9.6V14.8L12 17.4L7.5 14.8V9.6L12 7Z" fill="#000000" />
        </svg>
        <span>scrollcraft</span>
      </div>

      <div className="auth-card">
        <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.35rem', fontWeight: 700 }}>
          {mode === 'login' ? 'Sign in' : 'Create your account'}
        </h1>
        <p style={{ margin: '0 0 1.4rem', fontSize: '0.88rem', color: 'rgba(255,255,255,0.65)' }}>
          {mode === 'login'
            ? 'Sign in to continue to ScrollCraft'
            : 'Start free with 50 one-time credits'}
        </p>

        {error && <div className="err-box" style={{ marginBottom: '1rem', textAlign: 'left' }}>{error}</div>}

        <button
          type="button"
          className="auth-btn-google"
          onClick={async () => {
            const res = await api.googleAuth(email, name);
            setSessionToken(res.token);
            onAuthed();
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="auth-divider">OR</div>

        {!showEmailForm ? (
          <button
            type="button"
            className="auth-btn-email"
            onClick={() => setShowEmailForm(true)}
          >
            {mode === 'login' ? 'Sign in with email' : 'Sign up with email'}
          </button>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: '0.75rem', textAlign: 'left' }}>
            {mode === 'register' && (
              <div>
                <label className="label">Name</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="auth-btn-email" style={{ background: '#ffffff', color: '#000000' }}>
              {mode === 'login' ? 'Continue with email' : 'Create Free Account'}
            </button>
          </form>
        )}

        <p style={{ margin: '1.35rem 0 0', fontSize: '0.84rem', color: 'rgba(255,255,255,0.58)' }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            style={{
              background: 'none',
              border: 0,
              padding: 0,
              color: '#ffffff',
              fontWeight: 600,
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            {mode === 'login' ? 'Sign up for free' : 'Sign in'}
          </button>
        </p>
      </div>

      <div className="auth-footer">
        <div>&copy; 2026 ScrollCraft. All rights reserved.</div>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{
            marginTop: '0.45rem',
            background: 'none',
            border: 0,
            color: 'rgba(255,255,255,0.45)',
            font: 'inherit',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Back to widgets &amp; templates
        </button>
      </div>
    </div>
  );
}

export function SettingsPage({ onBalanceChange }: { onBalanceChange: (b: number) => void }) {
  const params = new URLSearchParams(window.location.search);
  const initialTab = params.get('tab') || 'billing';
  const [tab, setTab] = useState(initialTab);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [newKeyName, setNewKeyName] = useState('Claude Code Key');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [channel, setChannel] = useState<'stripe' | 'shopify'>('stripe');
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    api.getSettings().then((d) => {
      setData(d);
      if (typeof d.balance === 'number') onBalanceChange(d.balance);
    });
  };

  useEffect(() => {
    load();
  }, []);

  if (!data) return <div className="container">Loading settings...</div>;

  const user = data.user as { email: string; name: string; id: string };
  const workspace = data.workspace as { planId: string; billingInterval: string; billingChannel: string };
  const balance = data.balance as number;
  const ledger = (data.ledger as Array<{ id: string; reason: string; amount: number; balanceAfter: number; createdAt: string }>) || [];
  const rec = data.reconciliation as { sumAmount: number; latestBalanceAfter: number; matched: boolean };
  const domains = (data.domains as Array<{ id: string; hostname: string; cnameTarget: string; txtRecordName: string; txtRecordValue: string; status: string }>) || [];
  const members = (data.members as Array<{ userId: string; email: string; name: string; role: string }>) || [];
  const apiKeys = (data.apiKeys as Array<{ id: string; name: string; prefix: string; scopes: string[]; revokedAt?: string }>) || [];
  const mcpConns = (data.mcpConnections as Array<{ id: string; clientName: string; scopes: string[]; revokedAt?: string }>) || [];
  const auditLogs = (data.auditLogs as Array<{ id: string; action: string; actorVia: string; targetId: string; createdAt: string }>) || [];

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <span className="pill">Plan: {workspace.planId} · Billing: {workspace.billingChannel}</span>
          <h1 style={{ margin: '0.35rem 0 0' }}>Workspace Settings</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['profile', 'billing', 'integrations', 'domains', 'team', 'audit'].map((t) => (
            <button key={t} className={`btn btn-sm ${tab === t ? 'btn-primary' : ''}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="warn-box" style={{ marginBottom: '1rem' }}>{msg}</div>}

      {tab === 'profile' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Profile</h2>
          <p><strong>Name:</strong> {user.name}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>User ID:</strong> <code>{user.id}</code></p>
        </div>
      )}

      {tab === 'billing' && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>Credits &amp; Plan ({balance} credits)</h2>
                <div className="muted" style={{ fontSize: '0.84rem' }}>
                  Ledger reconciliation: sum={rec.sumAmount}, latest={rec.latestBalanceAfter}, matched={String(rec.matched)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <label className="muted" style={{ fontSize: '0.82rem' }}>Billing channel:</label>
                <select className="select" style={{ width: 'auto' }} value={channel} onChange={(e) => setChannel(e.target.value as 'stripe' | 'shopify')}>
                  <option value="stripe">Direct (Stripe)</option>
                  <option value="shopify">Shopify App Invoice</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              {(['pro_250', 'pro_1000', 'pro_3000'] as const).map((pid) => (
                <button
                  key={pid}
                  className="btn btn-primary"
                  onClick={async () => {
                    await api.upgradePlan(pid, 'yearly', channel);
                    setMsg(`Upgraded to ${pid} (${channel}) and granted monthly credits.`);
                    load();
                  }}
                >
                  Upgrade {pid.replace('_', ' ')} (Yearly)
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Immutable Credit Ledger</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '0.45rem' }}>Reason</th>
                  <th style={{ padding: '0.45rem' }}>Amount</th>
                  <th style={{ padding: '0.45rem' }}>Balance After</th>
                  <th style={{ padding: '0.45rem' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((l) => (
                  <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.45rem' }}>{l.reason}</td>
                    <td style={{ padding: '0.45rem', color: l.amount >= 0 ? 'var(--success)' : 'var(--warn)' }}>{l.amount >= 0 ? `+${l.amount}` : l.amount}</td>
                    <td style={{ padding: '0.45rem' }}>{l.balanceAfter}</td>
                    <td style={{ padding: '0.45rem', color: 'var(--muted)' }}>{l.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="card" style={{ display: 'grid', gap: '0.75rem' }}>
            <h2 style={{ margin: 0 }}>Personal API Keys (<code>stl_...</code>)</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input className="input" value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)} />
              <button
                className="btn btn-primary"
                onClick={async () => {
                  const res = await api.createApiKey(newKeyName);
                  setRevealedKey(res.rawKey);
                  load();
                }}
              >
                Create Key
              </button>
            </div>
            {revealedKey && (
              <div className="warn-box">
                <strong>Copy now (shown once):</strong> <code>{revealedKey}</code>
              </div>
            )}
            {apiKeys.map((k) => (
              <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                <div>
                  <strong>{k.name}</strong> (<code>{k.prefix}...</code>) · {k.scopes.join(', ')} {k.revokedAt ? '· REVOKED' : ''}
                </div>
                {!k.revokedAt && (
                  <button className="btn btn-sm btn-danger" onClick={async () => { await api.revokeApiKey(k.id); load(); }}>Revoke</button>
                )}
              </div>
            ))}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>MCP Server Setup (Claude Code / Cursor / VS Code)</h3>
            <pre style={{ background: 'var(--bg)', padding: '0.85rem', borderRadius: 8, overflowX: 'auto', fontSize: '0.8rem' }}>
{JSON.stringify({
  mcpServers: {
    scrollcraft: {
      type: 'http',
      url: `${window.location.origin}/mcp`,
      headers: { Authorization: 'Bearer stl_YOUR_API_KEY' },
    },
  },
}, null, 2)}
            </pre>
            <h4>Active OAuth MCP Connections</h4>
            {mcpConns.length === 0 ? <p className="muted">No OAuth MCP clients connected yet.</p> : mcpConns.map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0' }}>
                <span>{c.clientName} ({c.scopes.join(', ')}) {c.revokedAt ? '· REVOKED' : ''}</span>
                {!c.revokedAt && <button className="btn btn-sm btn-danger" onClick={async () => { await api.revokeMcp(c.id); load(); }}>Disconnect</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'domains' && (
        <div className="card" style={{ display: 'grid', gap: '0.85rem' }}>
          <h2 style={{ margin: 0 }}>Custom Domains (Pro)</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input className="input" value={newDomain} onChange={(e) => setNewDomain(e.target.value)} placeholder="stories.yourdomain.com" />
            <button
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await api.addDomain(newDomain);
                  setNewDomain('');
                  load();
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : 'Error');
                }
              }}
            >
              Add Domain
            </button>
          </div>
          {domains.map((d) => (
            <div key={d.id} style={{ background: 'var(--bg)', padding: '0.75rem', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{d.hostname} <span className="pill">{d.status}</span></strong>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="btn btn-sm btn-primary" onClick={async () => { await api.verifyDomain(d.id); load(); }}>Verify DNS</button>
                  <button className="btn btn-sm btn-danger" onClick={async () => { await api.removeDomain(d.id); load(); }}>Rollback</button>
                </div>
              </div>
              <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.4rem' }}>
                CNAME &rarr; <code>{d.cnameTarget}</code> | TXT <code>{d.txtRecordName}</code> = <code>{d.txtRecordValue}</code>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'team' && (
        <div className="card" style={{ display: 'grid', gap: '0.85rem' }}>
          <h2 style={{ margin: 0 }}>Team Members (Pro Shared Workspaces)</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: 1 }} value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Teammate name" />
            <input className="input" style={{ flex: 1 }} value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="teammate@company.com" />
            <button
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await api.addMember(memberEmail, memberName, 'editor');
                  setMemberEmail('');
                  setMemberName('');
                  load();
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : 'Error');
                }
              }}
            >
              Invite Editor
            </button>
          </div>
          {members.map((m) => (
            <div key={m.userId} style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
              <span>{m.name} ({m.email}) — <strong>{m.role}</strong></span>
              {m.role !== 'owner' && (
                <button className="btn btn-sm btn-danger" onClick={async () => { await api.removeMember(m.userId); load(); }}>Remove</button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Audit Log (Human &amp; Agent Actions)</h2>
          {auditLogs.map((a) => (
            <div key={a.id} style={{ borderBottom: '1px solid var(--border)', padding: '0.45rem 0', fontSize: '0.82rem' }}>
              <strong>{a.action}</strong> via <code>{a.actorVia}</code> on <code>{a.targetId}</code> <span className="muted">({a.createdAt})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
