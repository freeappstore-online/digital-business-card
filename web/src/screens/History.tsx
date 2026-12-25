import { useState } from 'react';
import { CardArt } from '../components/CardArt';
import { Icon } from '../components/Icon';
import { clearHistory, filterHistory, listHistory, removeHistoryEntry } from '../lib/history';
import { useI18n } from '../lib/i18n';

type HistoryProps = {
  onNavigate: (href: string) => void;
};

export function History({ onNavigate }: HistoryProps) {
  const { t, locale } = useI18n();
  const [entries, setEntries] = useState(listHistory);
  const [query, setQuery] = useState('');

  const refresh = () => setEntries(listHistory());
  const filtered = filterHistory(entries, query);

  const formatWhen = (value: number) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value));
    } catch {
      return new Date(value).toLocaleString();
    }
  };

  if (!entries.length) {
    return (
      <div className="empty-state">
        <CardArt history />
        <h2>{t.history.emptyTitle}</h2>
        <p>{t.history.empty}</p>
      </div>
    );
  }

  return (
    <div className="app-screen">
      <div className="app-screen__toolbar">
        <p className="app-lead">{t.history.description}</p>
        <button type="button" className="clear-history" onClick={() => {
          clearHistory();
          setQuery('');
          refresh();
        }}>
          {t.history.clear}
        </button>
      </div>

      <div className="history-search">
        <label htmlFor="history-search" className="sr-only">
          {t.history.searchLabel}
        </label>
        <Icon name="search" size={18} />
        <input
          id="history-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder={t.history.searchPlaceholder}
          autoComplete="off"
        />
        {query ? (
          <button
            type="button"
            className="history-search__clear"
            aria-label={t.history.clearSearch}
            onClick={() => setQuery('')}
          >
            <Icon name="close" size={16} />
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <p role="status" className="history-empty-search">
          {t.history.noMatches}
        </p>
      ) : (
      <ul className="app-list">
          {filtered.map((entry) => {
            const roleLine = [entry.headline, entry.company].filter(Boolean).join(' · ');
            return (
              <li key={`${entry.id}-${entry.viewedAt}`} className="app-list__row">
                <button
                  type="button"
                  className="app-list__hit"
                  onClick={() => onNavigate(`/c/${encodeURIComponent(entry.id)}`)}
                >
                  {entry.photo ? (
                    <img src={entry.photo} alt="" className="app-list__avatar" />
                  ) : (
                    <span className="app-list__avatar app-list__avatar--initials" aria-hidden="true">
                      {(entry.displayName.trim()[0] || '?').toUpperCase()}
                    </span>
                  )}
                  <span className="app-list__text">
                    <span className="app-list__title">{entry.displayName}</span>
                    {roleLine ? <span className="app-list__subtitle">{roleLine}</span> : null}
                    <span className="app-list__date">{formatWhen(entry.viewedAt)}</span>
                  </span>
                  <Icon name="next" size={17} />
                </button>
                <button
                  type="button"
                  className="app-list__more"
                  aria-label={`${t.history.remove}: ${entry.displayName}`}
                  onClick={() => {
                    removeHistoryEntry(entry.id);
                    refresh();
                  }}
                >
                  <Icon name="close" size={17} />
                </button>
              </li>
            );
          })}
      </ul>
      )}
    </div>
  );
}
