import React, { useEffect, useState } from 'react';
import { api, getSessionToken, setSessionToken } from './api.ts';
import { MarketingPage } from './pages/MarketingPage.tsx';
import { PlaygroundPage } from './pages/PlaygroundPage.tsx';
import { EditorPage } from './pages/EditorPage.tsx';
import { LoginWall, SettingsPage } from './pages/AuthAndSettingsPage.tsx';

export function App() {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [isAuthed, setIsAuthed] = useState<boolean>(() => Boolean(getSessionToken()));
  const [balance, setBalance] = useState<number>(0);

  const navigate = (to: string) => {
    const [pathOnly] = to.split('#');
    window.history.pushState(null, '', to);
    setRoute(pathOnly.split('?')[0] || '/');
  };

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshMe = () => {
    if (!getSessionToken()) {
      setIsAuthed(false);
      return;
    }
    api
      .me()
      .then((d) => {
        setIsAuthed(true);
        setBalance(d.balance);
      })
      .catch(() => {
        setSessionToken(null);
        setIsAuthed(false);
      });
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const handleUseTemplate = async (templateId: string) => {
    if (!isAuthed) {
      localStorage.setItem('scrollcraft_pending_template', templateId);
      navigate('/login');
      return;
    }
    const res = await api.createStory({ templateId });
    navigate(`/editor/${res.story.id}`);
  };

  const handleTryWcfgInEditor = async (wcfg: string) => {
    if (!isAuthed) {
      localStorage.setItem('scrollcraft_pending_wcfg', wcfg);
      navigate('/login');
      return;
    }
    const res = await api.createStory({ wcfg });
    navigate(`/editor/${res.story.id}`);
  };

  const handleAuthed = async () => {
    refreshMe();
    const pendingTpl = localStorage.getItem('scrollcraft_pending_template');
    const pendingWcfg = localStorage.getItem('scrollcraft_pending_wcfg');
    if (pendingTpl) {
      localStorage.removeItem('scrollcraft_pending_template');
      const res = await api.createStory({ templateId: pendingTpl });
      navigate(`/editor/${res.story.id}`);
      return;
    }
    if (pendingWcfg) {
      localStorage.removeItem('scrollcraft_pending_wcfg');
      const res = await api.createStory({ wcfg: pendingWcfg });
      navigate(`/editor/${res.story.id}`);
      return;
    }
    navigate('/app');
  };

  const isAuthRoute = route === '/login' || route === '/auth/login' || route === '/auth/register';
  const isEditorRoute = route.startsWith('/editor/') || route === '/app' || route === '/settings';
  const showAuthWall = isAuthRoute || (isEditorRoute && !isAuthed);

  if (showAuthWall) {
    return (
      <LoginWall
        initialMode={route === '/auth/register' ? 'register' : 'login'}
        navigate={navigate}
        onAuthed={handleAuthed}
      />
    );
  }

  return (
    <div>
      <header className="topbar">
        <div className="brand" onClick={() => navigate('/')}>
          <span className="brand-dot" />
          <span>ScrollCraft</span>
        </div>
        <nav className="nav">
          <button className={`nav-btn ${route === '/' ? 'active' : ''}`} onClick={() => navigate('/')}>Home</button>
          <button className={`nav-btn ${route.startsWith('/widgets') ? 'active' : ''}`} onClick={() => navigate('/widgets/scroll-video')}>Widgets</button>
          <button className={`nav-btn ${route === '/templates' ? 'active' : ''}`} onClick={() => navigate('/templates')}>Templates (151)</button>
          <button className={`nav-btn ${route.startsWith('/tools/') ? 'active' : ''}`} onClick={() => navigate('/tools/data-storytelling-maker/')}>Free Makers</button>
          <button className={`nav-btn ${route === '/app' || route.startsWith('/editor/') ? 'active' : ''}`} onClick={() => navigate('/app')}>Editor</button>
          {isAuthed ? (
            <>
              <button className={`nav-btn ${route === '/settings' ? 'active' : ''}`} onClick={() => navigate('/settings?tab=billing')}>
                Settings ({balance} cr)
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  setSessionToken(null);
                  setIsAuthed(false);
                  navigate('/');
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <button className="btn btn-sm btn-primary" onClick={() => navigate('/auth/login')}>Sign in</button>
          )}
        </nav>
      </header>

      {route.startsWith('/widgets/') ? (
        <PlaygroundPage
          slug={route.slice('/widgets/'.length) || 'scroll-video'}
          navigate={navigate}
          onTryInEditor={handleTryWcfgInEditor}
        />
      ) : route === '/settings' ? (
        <SettingsPage onBalanceChange={setBalance} />
      ) : route === '/app' ? (
        <EditorPage navigate={navigate} balance={balance} onBalanceChange={setBalance} />
      ) : route.startsWith('/editor/') ? (
        <EditorPage
          storyId={route.slice('/editor/'.length)}
          navigate={navigate}
          balance={balance}
          onBalanceChange={setBalance}
        />
      ) : (
        <MarketingPage
          route={route}
          navigate={navigate}
          onUseTemplate={handleUseTemplate}
          onStartGeneratedStory={(id) => navigate(`/editor/${id}`)}
          isAuthed={isAuthed}
        />
      )}
    </div>
  );
}
