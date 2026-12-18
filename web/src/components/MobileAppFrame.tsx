import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useAuth } from '@freeappstore/sdk/hooks';
import { Avatar, OfflineBanner, SkipLink, ToastProvider } from '@freeappstore/sdk/ui';
import { fas } from '../fas';
import { LOCALE_OPTIONS, useI18n, type Locale } from '../lib/i18n';
import { Icon } from './Icon';

type MobileAppFrameProps = {
  path: string;
  title: string;
  /** Hide bottom tabs on stacked screens like edit/create/profile. */
  hideTabs?: boolean;
  onNavigate: (href: string) => void;
  children: ReactNode;
};

function LangSelect() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="app-lang">
      <Icon name="globe" size={18} />
      <span aria-hidden="true">{locale.toUpperCase()}</span>
      <select
        className="lang-select"
        value={locale}
        onChange={(event) => setLocale(event.currentTarget.value as Locale)}
        aria-label={t.langSelectAria}
      >
        {LOCALE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </label>
  );
}

export function MobileAppFrame({
  path,
  title,
  hideTabs = false,
  onNavigate,
  children,
}: MobileAppFrameProps) {
  const { t } = useI18n();
  const { user } = useAuth(fas);
  const mainRef = useRef<HTMLElement | null>(null);
  const onHistory = path === '/history';
  const onCards = !onHistory && !hideTabs;
  const scrollPositions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    main.scrollTop = scrollPositions.current.get(path) ?? 0;
    return () => { scrollPositions.current.set(path, main.scrollTop); };
  }, [path]);

  return (
    <ToastProvider>
      <div className="app-phone">
        <SkipLink mainRef={mainRef} />
        <OfflineBanner />

        {!hideTabs ? (
          <header className="app-topbar">
            <h1 className="app-topbar__title">{title}</h1>
            <div className="app-topbar__actions">
              <LangSelect />
              <button
                type="button"
                className="app-topbar__profile"
                aria-label={t.nav.profile}
                onClick={() => onNavigate('/profile')}
              >
                <Avatar user={user} size={user ? 38 : 21} />
              </button>
            </div>
          </header>
        ) : null}

        <main id="main" ref={mainRef} tabIndex={-1} className="app-main">
          {children}
        </main>

        {!hideTabs ? (
          <nav className="app-tabbar" aria-label={t.nav.mainAria}>
            <button
              type="button"
              className={onCards ? 'app-tab app-tab--active' : 'app-tab'}
              aria-current={onCards ? 'page' : undefined}
              onClick={() => onNavigate('/')}
            >
              <Icon name="cards" size={24} />
              <span>{t.nav.myCards}</span>
            </button>
            <button
              type="button"
              className={onHistory ? 'app-tab app-tab--active' : 'app-tab'}
              aria-current={onHistory ? 'page' : undefined}
              onClick={() => onNavigate('/history')}
            >
              <Icon name="history" size={24} />
              <span>{t.nav.history}</span>
            </button>
          </nav>
        ) : null}
      </div>
    </ToastProvider>
  );
}
