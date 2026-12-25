import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '@freeappstore/sdk/hooks';
import { Spinner, useToast } from '@freeappstore/sdk/ui';
import { CardArt, CardWaves } from '../components/CardArt';
import { Icon } from '../components/Icon';
import { SignIn } from '../components/SignIn';
import { fas } from '../fas';
import {
  cardFromDocument,
  cardsCollection,
  duplicateCard,
  publicCardPath,
  publicCardUrl,
  type CardDocument,
} from '../lib/card';
import { useI18n } from '../lib/i18n';
import { QrCode } from '../lib/QrCode';

type CardListProps = {
  onNavigate: (href: string) => void;
};

function CardQrDialog({ card, copyFailed, onDismiss }: {
  card: CardDocument;
  copyFailed: boolean;
  onDismiss: () => void;
}) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const link = useRef<HTMLInputElement>(null);
  const url = publicCardUrl(card.id);
  const label = t.share.qrAlt(card.displayName);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    if (copyFailed) link.current?.focus();
    return () => modal.close();
  }, [copyFailed]);

  return (
    <dialog ref={dialog} className="card-qr" aria-label={label} onCancel={onDismiss}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onDismiss();
        }
      }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
      <div className="card-qr__content" data-card-theme={card.theme}>
        <div className="card-qr__header">
          <CardWaves />
          <h2>{card.displayName}</h2>
          <button type="button" aria-label={t.cards.close} onClick={onDismiss}>
            <Icon name="close" />
          </button>
        </div>
        <QrCode value={url} label={label} className="card-qr__code" />
        {copyFailed && <p role="alert">{t.share.copyFailedToast}</p>}
        <input ref={link} readOnly value={url} aria-label={t.share.copyLink}
          onFocus={(event) => event.currentTarget.select()} />
      </div>
    </dialog>
  );
}

export function CardList({ onNavigate }: CardListProps) {
  const { user, loading: authLoading } = useAuth(fas);
  const { t } = useI18n();
  const toast = useToast();
  const [cards, setCards] = useState<CardDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [qr, setQr] = useState<{ card: CardDocument; copyFailed: boolean } | null>(null);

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

  const copyLink = async (card: CardDocument) => {
    setMenuId(null);
    try {
      await navigator.clipboard.writeText(publicCardUrl(card.id));
      toast.show(t.share.copiedToast, { variant: 'success' });
    } catch {
      setQr({ card, copyFailed: true });
    }
  };

  const duplicate = async (source: CardDocument) => {
    setMenuId(null);
    setDuplicatingId(source.id);
    try {
      const { card, privateSaveFailed } = await duplicateCard(fas, source, t.cards.copySuffix);
      setCards((current) => [card, ...current.filter((item) => item.id !== card.id)]);
      if (privateSaveFailed) {
        toast.show(t.myCard.privateSaveError, { variant: 'error' });
      } else {
        toast.show(t.cards.duplicatedToast, { variant: 'success' });
      }
    } catch {
      toast.show(t.cards.duplicateError, { variant: 'error' });
    } finally {
      setDuplicatingId(null);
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
              <li key={card.id} className="wallet-card" data-card-theme={card.theme} aria-label={card.displayName} onKeyDown={(event) => {
                if (event.key === 'Escape' && open) {
                  setMenuId(null);
                  event.currentTarget.querySelector<HTMLButtonElement>('.wallet-card__more')?.focus();
                }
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
                </button>
                <button type="button" className="wallet-card__more" aria-expanded={open}
                  aria-label={`${t.cards.moreActions}: ${card.displayName}`}
                  onClick={() => setMenuId(open ? null : card.id)}>
                  <Icon name="more" />
                </button>
                <div className="wallet-card__actions">
                  <button type="button" onClick={() => onNavigate(publicCardPath(card.id))}>
                    <Icon name="open" /> {t.cards.openPublic}
                  </button>
                  <button type="button" onClick={() => void copyLink(card)}>
                    <Icon name="link" /> {t.share.copyLink}
                  </button>
                  <button type="button" aria-haspopup="dialog" onClick={() => {
                    setMenuId(null);
                    setQr({ card, copyFailed: false });
                  }}>
                    <Icon name="qr" /> {t.cards.qrAction}
                  </button>
                  <button type="button" disabled={duplicatingId !== null || deletingId === card.id}
                    aria-busy={duplicatingId === card.id} onClick={() => void duplicate(card)}>
                    {duplicatingId === card.id ? <Spinner /> : <Icon name="copy" />} {t.cards.duplicate}
                  </button>
                </div>
                {open ? (
                  <div className="wallet-card__menu">
                    <button type="button" onClick={edit}>
                      <Icon name="edit" size={17} /> {t.cards.edit}
                    </button>
                    <button type="button" disabled={deletingId === card.id || duplicatingId === card.id} onClick={() => void removeCard(card.id)}>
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
      {qr && <CardQrDialog {...qr} onDismiss={() => setQr(null)} />}
    </div>
  );
}
