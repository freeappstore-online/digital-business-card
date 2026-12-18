import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@freeappstore/sdk/hooks';
import { ProfilePage, SkipLink, ToastProvider, useDocumentTitle, useTextSize } from '@freeappstore/sdk/ui';
import { fas } from './fas';
import { Icon } from './components/Icon';
import { MobileAppFrame } from './components/MobileAppFrame';
import { LocaleProvider, useI18n } from './lib/i18n';
import { CardList } from './screens/CardList';
import { History } from './screens/History';
import { MyCard } from './screens/MyCard';
import { PublicCard } from './screens/PublicCard';

export { fas };

function matchPublicCard(path: string): string | null {
  const match = /^\/c\/([^/]+)\/?$/.exec(path);
  return match ? decodeURIComponent(match[1]) : null;
}

function matchEditCard(path: string): string | null | undefined {
  if (path === '/my/new') return null;
  const match = /^\/my\/([^/]+)\/?$/.exec(path);
  if (!match) return undefined;
  return decodeURIComponent(match[1]);
}

function AppShell() {
  useTheme();
  useTextSize();
  const { t } = useI18n();
  const [path, setPath] = useState(() => window.location.pathname);
  const scanMainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => setPath(window.location.pathname);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const navigate = (href: string) => {
    if (href === path) return;
    window.history.pushState({ from: path }, '', href);
    setPath(window.location.pathname);
    window.scrollTo(0, 0);
  };

  const publicCardId = matchPublicCard(path);
  const editCardId = matchEditCard(path);
  const onProfile = path === '/profile';
  const returnToList = () => {
    if (window.history.state?.from === '/history' || window.history.state?.from === '/') {
      window.history.back();
    } else {
      navigate('/');
    }
  };

  const title =
    editCardId === null
      ? t.myCard.createTitle
      : editCardId
        ? t.myCard.title
        : onProfile
          ? t.nav.profile
          : path === '/history'
            ? t.history.title
            : t.cards.title;

  useDocumentTitle(`${title} — ${t.appName}`);

  if (publicCardId) {
    return (
      <ToastProvider>
        <SkipLink mainRef={scanMainRef} />
        <main id="main" ref={scanMainRef} tabIndex={-1} className="scan-shell">
          <PublicCard key={publicCardId} cardId={publicCardId} onNavigate={navigate} onBack={returnToList} />
        </main>
      </ToastProvider>
    );
  }

  const hideTabs = editCardId !== undefined || onProfile;

  return (
    <MobileAppFrame
      path={path}
      title={title}
      hideTabs={hideTabs}
      onNavigate={navigate}
    >
      {onProfile ? (
        <div className="app-screen app-screen--profile">
          <button type="button" className="stack-back" onClick={returnToList}>
            <Icon name="back" /> {t.publicCard.back}
          </button>
          <ProfilePage app={fas} appName={t.appName} about={<p>{t.profileAbout}</p>} />
        </div>
      ) : editCardId !== undefined ? (
        <MyCard cardId={editCardId} onNavigate={navigate} />
      ) : path === '/history' ? (
        <History onNavigate={navigate} />
      ) : (
        <CardList onNavigate={navigate} />
      )}
    </MobileAppFrame>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <AppShell />
    </LocaleProvider>
  );
}
