import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDocumentTitle, Spinner, useToast } from '@freeappstore/sdk/ui';
import { useAuth } from '@freeappstore/sdk/hooks';
import { fas } from '../fas';
import {
  cardFromDocument,
  cardsCollection,
  downloadVCard,
  publicCardUrl,
  resolveInstagramUrl,
  resolveTelegramUrl,
  resolveWhatsAppUrl,
  savesCounterKey,
  viewsCounterKey,
  type CardDocument,
} from '../lib/card';
import { recordHistoryView } from '../lib/history';
import { useI18n } from '../lib/i18n';
import { QrCode } from '../lib/QrCode';
import { Icon } from '../components/Icon';
import { CardWaves } from '../components/CardArt';

type PublicCardProps = {
  cardId: string;
  onNavigate: (href: string) => void;
  onBack: () => void;
};

export function PublicCard({ cardId, onNavigate, onBack }: PublicCardProps) {
  const { t } = useI18n();
  const toast = useToast();
  const { user, loading: authLoading } = useAuth(fas);
  const [card, setCard] = useState<CardDocument | null>(null);
  const [views, setViews] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const showQr = useRef<HTMLButtonElement>(null);
  const showFront = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const target = flipped ? showFront : showQr;
    target.current?.focus({ preventScroll: true });
  }, [flipped]);

  useDocumentTitle(
    card ? `${card.displayName} — ${t.appName}` : `${t.publicCard.loadingTitle} — ${t.appName}`,
  );

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    setFlipped(false);
    setIsOwner(false);

    void (async () => {
      try {
        const doc = await cardsCollection(fas).get(cardId);
        if (ac.signal.aborted) return;
        if (!doc) {
          setCard(null);
          setError(t.publicCard.notFound);
          return;
        }
        const next = cardFromDocument(doc);
        setCard(next);
        recordHistoryView({
          id: next.id,
          displayName: next.displayName,
          headline: next.headline,
          company: next.company,
          photo: next.photo,
        });
      } catch (err) {
        if (!ac.signal.aborted) {
          const raw = err instanceof Error ? err.message : t.publicCard.loadError;
          setError(/\b401\b/.test(raw) ? t.publicCard.notPublic : raw);
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();

    return () => ac.abort();
  }, [cardId, t.publicCard.loadError, t.publicCard.notFound, t.publicCard.notPublic]);

  useEffect(() => {
    if (!card || authLoading || !user) {
      setIsOwner(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { documents } = await cardsCollection(fas).query({
          owner: user.id,
          limit: 100,
          orderBy: 'created_at',
          order: 'desc',
        });
        if (!cancelled) setIsOwner(documents.some((doc) => doc.id === card.id));
      } catch {
        if (!cancelled) setIsOwner(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [card, user, authLoading]);

  useEffect(() => {
    if (!card || authLoading) return;
    const key = viewsCounterKey(card.id);
    const seenKey = `fas:card-viewed:${card.id}`;
    let cancelled = false;

    void (async () => {
      try {
        let count = await fas.counters.get(key);
        if (cancelled) return;
        setViews(count);

        if (user && !sessionStorage.getItem(seenKey)) {
          count = await fas.counters.increment(key, 1);
          if (cancelled) return;
          sessionStorage.setItem(seenKey, '1');
          setViews(count);
        }
      } catch {
        if (!cancelled) setViews((current) => current ?? 0);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [card, user, authLoading]);

  const saveContact = () => {
    if (!card) return;
    downloadVCard(card, publicCardUrl(card.id));
    toast.show(t.publicCard.vCardDownloaded, { variant: 'success' });

    const seenKey = `fas:card-saved:${card.id}`;
    if (!user || sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, '1');
    void fas.counters
      .increment(savesCounterKey(card.id), 1)
      .catch(() => sessionStorage.removeItem(seenKey));
  };

  const goEdit = () => {
    if (card) onNavigate(`/my/${encodeURIComponent(card.id)}`);
    else onNavigate('/');
  };

  const backControl = (
    <button type="button" className="scan-page__back" onClick={onBack}>
      <Icon name="back" /> {t.publicCard.back}
    </button>
  );

  if (loading) {
    return (
      <div className="scan-page">
        {backControl}
        <p role="status">{t.publicCard.loading}</p>
        <Spinner />
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="scan-page">
        {backControl}
        <p role="alert">{error ?? t.publicCard.unavailable}</p>
      </div>
    );
  }

  const url = publicCardUrl(card.id);
  const roleLine = [card.headline, card.company].filter(Boolean).join(' · ');
  const igUrl = resolveInstagramUrl(card.instagram);
  const waUrl = resolveWhatsAppUrl(card.whatsapp);
  const tgUrl = resolveTelegramUrl(card.telegram);

  const links = [
    card.website ? { label: t.preview.website, href: card.website } : null,
    card.linkedin ? { label: 'LinkedIn', href: card.linkedin } : null,
    card.x ? { label: 'X', href: card.x } : null,
    card.github ? { label: 'GitHub', href: card.github } : null,
    igUrl ? { label: 'Instagram', href: igUrl } : null,
    waUrl ? { label: 'WhatsApp', href: waUrl } : null,
    tgUrl ? { label: 'Telegram', href: tgUrl } : null,
  ].filter(Boolean) as { label: string; href: string }[];

  const copyWeChat = async () => {
    if (!card.wechat) return;
    try {
      await navigator.clipboard.writeText(card.wechat);
      toast.show(t.publicCard.wechatCopied, { variant: 'success' });
    } catch {
      // Clipboard unavailable — ignore.
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.show(t.share.copiedToast, { variant: 'success' });
    } catch {
      toast.show(t.share.copyFailedToast, { variant: 'error' });
    }
  };

  return (
    <div className="scan-page">
      {backControl}
      <div className="card-3d-stage">
        <div className={flipped ? 'card-3d-flipper card-3d-flipper--flipped' : 'card-3d-flipper'}>
            <article
              className="visitor-card card-3d-face card-3d-face--front"
              data-card-theme={card.theme}
              aria-label={t.preview.cardAria(card.displayName)}
              aria-hidden={flipped}
              inert={flipped}
            >
              <div className="visitor-card__banner"><CardWaves /></div>

              <div className="visitor-card__body">
                <div className="visitor-card__avatar-wrap">
                  {card.photo ? (
                    <img
                      src={card.photo}
                      alt={card.displayName || t.preview.photoAlt}
                      className="visitor-card__avatar"
                    />
                  ) : (
                    <div
                      className="visitor-card__avatar visitor-card__avatar--initials"
                      aria-hidden="true"
                    >
                      {(card.displayName.trim()[0] || '?').toUpperCase()}
                    </div>
                  )}
                </div>

                <h1 className="visitor-card__name">{card.displayName}</h1>
                {roleLine ? <p className="visitor-card__role">{roleLine}</p> : null}
                {card.location ? <p className="visitor-card__location">{card.location}</p> : null}
                {card.bio ? <p className="visitor-card__bio">{card.bio}</p> : null}

                <div className="visitor-card__cta-row">
                  <button
                    type="button"
                    className="btn btn--primary visitor-card__save"
                    tabIndex={flipped ? -1 : 0}
                    onClick={saveContact}
                  >
                    <Icon name="addContact" /> {t.publicCard.saveContact}
                  </button>
                  <button
                    ref={showQr}
                    type="button"
                    className="btn visitor-card__flip-btn"
                    tabIndex={flipped ? -1 : 0}
                    onClick={() => setFlipped(true)}
                  >
                    <Icon name="qr" /> {t.publicCard.flipToQr}
                  </button>
                </div>

                {(card.phone || card.email || card.wechat) && (
                  <div className="visitor-card__contacts">
                    {card.phone ? (
                      <a
                        className="visitor-card__row"
                        href={`tel:${card.phone}`}
                        tabIndex={flipped ? -1 : 0}
                      >
                        <Icon name="phone" />
                        <span className="visitor-card__row-label">{t.preview.phone}</span>
                        <span className="visitor-card__row-value">{card.phone}</span>
                        <Icon name="next" size={16} />
                      </a>
                    ) : null}
                    {card.email ? (
                      <a
                        className="visitor-card__row"
                        href={`mailto:${card.email}`}
                        tabIndex={flipped ? -1 : 0}
                      >
                        <Icon name="email" />
                        <span className="visitor-card__row-label">{t.preview.email}</span>
                        <span className="visitor-card__row-value">{card.email}</span>
                        <Icon name="next" size={16} />
                      </a>
                    ) : null}
                    {card.wechat ? (
                      <button
                        type="button"
                        className="visitor-card__row"
                        tabIndex={flipped ? -1 : 0}
                        onClick={() => void copyWeChat()}
                      >
                        <Icon name="copy" />
                        <span className="visitor-card__row-label">{t.preview.wechat}</span>
                        <span className="visitor-card__row-value">{card.wechat}</span>
                        <Icon name="next" size={16} />
                      </button>
                    ) : null}
                  </div>
                )}

                {links.length > 0 ? (
                  <ul className="visitor-card__links">
                    {links.map((link) => (
                      <li key={link.href}>
                        <a
                          className="visitor-card__pill"
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          tabIndex={flipped ? -1 : 0}
                        >
                          {link.label} <Icon name="open" size={14} />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {typeof views === 'number' && views > 0 ? (
                  <p className="visitor-card__views" aria-live="polite">
                    <Icon name="eye" size={16} /> {t.preview.views(views)}
                  </p>
                ) : null}
              </div>
            </article>

            <section
              className="visitor-card card-3d-face card-3d-face--back"
              aria-label={t.share.qrAlt(card.displayName)}
              aria-hidden={!flipped}
              inert={!flipped}
            >
              <div className="visitor-card__banner"><CardWaves /></div>
              <div className="visitor-card__body visitor-card__back-body">
                <h2 className="visitor-card__back-title">{card.displayName}</h2>
                {roleLine ? <p className="visitor-card__role">{roleLine}</p> : null}

                <div className="visitor-card__qr">
                  <QrCode
                    value={url}
                    label={t.share.qrAlt(card.displayName)}
                    className="share-panel__qr-svg"
                  />
                </div>

                <div className="visitor-card__cta-row">
                  <button
                    type="button"
                    className="btn btn--primary visitor-card__save"
                    tabIndex={flipped ? 0 : -1}
                    onClick={() => void copyLink()}
                  >
                    <Icon name="copy" size={18} /> {t.share.copyLink}
                  </button>
                  <button
                    ref={showFront}
                    type="button"
                    className="btn visitor-card__flip-btn"
                    tabIndex={flipped ? 0 : -1}
                    onClick={() => setFlipped(false)}
                  >
                    <Icon name="back" size={18} /> {t.publicCard.flipToFront}
                  </button>
                </div>
              </div>
            </section>
          </div>
      </div>

      {isOwner ? (
        <div className="scan-page__footer">
          <button type="button" className="btn" onClick={goEdit}>
            <Icon name="edit" size={18} /> {t.publicCard.editThisCard}
          </button>
        </div>
      ) : null}
    </div>
  );
}
