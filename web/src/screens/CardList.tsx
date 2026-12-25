import { useEffect, useState } from 'react';
import { useAuth } from '@freeappstore/sdk/hooks';
import { Spinner, useToast } from '@freeappstore/sdk/ui';
import { CardArt, CardWaves } from '../components/CardArt';
import { Icon } from '../components/Icon';
import { SignIn } from '../components/SignIn';
import { fas } from '../fas';
import {
  cardFromDocument,
  cardsCollection,
  type CardDocument,
} from '../lib/card';
import { useI18n } from '../lib/i18n';

type CardListProps = {
  onNavigate: (href: string) => void;
};

export function CardList({ onNavigate }: CardListProps) {
  const { user, loading: authLoading } = useAuth(fas);
  const { t } = useI18n();
  const toast = useToast();
  const [cards, setCards] = useState<CardDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setCards([]);
      setError(null);
      return;
    }

    const ac = new AbortController();
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const { documents } = await cardsCollection(fas).query({
          owner: user.id,
          limit: 100,
          orderBy: 'created_at',
          order: 'desc',
        });
        if (ac.signal.aborted) return;
        setCards(documents.map((doc) => cardFromDocument(doc)));
      } catch (err) {
        if (!ac.signal.aborted) {
          const raw = err instanceof Error ? err.message : t.myCard.loadError;
          setError(/unknown app/i.test(raw) ? t.myCard.unknownAppError : raw);
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();

    return () => ac.abort();
  }, [user, t.myCard.loadError, t.myCard.unknownAppError]);

  const removeCard = async (id: string) => {
    if (!window.confirm(t.cards.deleteConfirm)) return;
    setDeletingId(id);
    setMenuId(null);
    try {
      await cardsCollection(fas).delete(id);
      setCards((current) => current.filter((card) => card.id !== id));
      toast.show(t.cards.deletedToast, { variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : t.cards.deleteError;
      toast.show(message, { variant: 'error' });
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="app-screen app-screen--center">
        <p role="status">{t.myCard.loadingAccount}</p>
        <Spinner />
      </div>
    );
  }

  if (!user) return <SignIn />;

  const newCard = (
    <button type="button" className="btn btn--primary" onClick={() => onNavigate('/my/new')}>
      <Icon name="plus" /> {t.cards.create}
    </button>
  );

  if (!loading && !error && cards.length === 0) {
    return (
      <div className="empty-state">
        <CardArt />
        <h2>{t.cards.welcome}</h2>
        <p>{t.cards.empty}</p>
        {newCard}
      </div>
    );
  }

  return (
    <div className="app-screen">
      {loading ? (
        <div className="app-screen__center">
          <p role="status">{t.cards.loading}</p>
          <Spinner />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="form-alert">
          {error}
        </p>
      ) : null}

      {cards.length > 0 ? (
        <ul className="wallet">
          {cards.map((card) => {
            const roleLine = [card.headline, card.company].filter(Boolean).join(' · ');
            const open = menuId === card.id;
            const edit = () => onNavigate(`/my/${encodeURIComponent(card.id)}`);
            return (
              <li key={card.id} className="wallet-card" data-card-theme={card.theme} onKeyDown={(event) => {
                if (event.key === 'Escape') setMenuId(null);
              }}>
                <CardWaves />
                <button type="button" className="wallet-card__identity" onClick={edit}
                  aria-label={`${t.cards.edit}: ${card.displayName}`}>
                  {card.photo ? (
                    <img src={card.photo} alt="" className="app-list__avatar" />
                  ) : (
                    <span className="app-list__avatar app-list__avatar--initials" aria-hidden="true">
                      {(card.displayName.trim()[0] || '?').toUpperCase()}
                    </span>
                  )}
                  <span className="app-list__text">
                    <span className="app-list__title">{card.displayName || t.preview.fallbackName}</span>
                    {roleLine ? <span className="app-list__subtitle">{roleLine}</span> : null}
                  </span>
                  <Icon name="edit" size={18} />
                </button>
                <div className="wallet-card__actions">
                  <button type="button" onClick={() => onNavigate(`/c/${encodeURIComponent(card.id)}`)}>
                    <Icon name="open" size={17} /> {t.cards.openPublic}
                  </button>
                  <button type="button" aria-expanded={open}
                    aria-label={`${t.cards.moreActions}: ${card.displayName}`}
                    onClick={() => setMenuId(open ? null : card.id)}>
                    <Icon name="more" />
                  </button>
                </div>
                {open ? (
                  <div className="wallet-card__menu">
                    <button type="button" onClick={edit}>
                      <Icon name="edit" size={17} /> {t.cards.edit}
                    </button>
                    <button type="button" disabled={deletingId === card.id} onClick={() => void removeCard(card.id)}>
                      <Icon name="trash" size={17} /> {t.cards.delete}
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {!loading && newCard}
    </div>
  );
}
