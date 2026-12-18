import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@freeappstore/sdk/hooks';
import { Spinner, useToast } from '@freeappstore/sdk/ui';
import { fas } from '../fas';
import { CardForm } from '../components/CardForm';
import { CardPreview } from '../components/CardPreview';
import { SharePanel } from '../components/SharePanel';
import { SignIn } from '../components/SignIn';
import { Icon } from '../components/Icon';
import { pwa } from '../fas-capabilities/pwa';
import {
  cardFromDocument,
  cardsCollection,
  EMPTY_CARD,
  mergePrivateFields,
  normalizeCard,
  privateFieldsKey,
  savesCounterKey,
  splitPrivateFields,
  validateCard,
  viewsCounterKey,
  type PrivateFields,
  type BusinessCard,
} from '../lib/card';
import { useI18n } from '../lib/i18n';

type MyCardProps = {
  cardId: string | null;
  onNavigate: (href: string) => void;
};

export function MyCard({ cardId: routeCardId, onNavigate }: MyCardProps) {
  const { user, loading: authLoading } = useAuth(fas);
  const { t } = useI18n();
  const toast = useToast();
  const [draft, setDraft] = useState<BusinessCard>(EMPTY_CARD);
  const [saved, setSaved] = useState<BusinessCard>(EMPTY_CARD);
  const [cardId, setCardId] = useState<string | null>(routeCardId);
  const [views, setViews] = useState<number | null>(null);
  const [saves, setSaves] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [panel, setPanel] = useState<'edit' | 'preview' | 'share'>('edit');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const busy = useRef(false);
  busy.current = dirty || saving;
  const creating = routeCardId === null;

  useEffect(() => pwa.addBusyGuard(() => busy.current), []);

  useEffect(() => {
    setSaveError(null);
    if (creating || !user) setPanel('edit');
    if (!user) {
      setCardId(null);
      setDraft(EMPTY_CARD);
      setSaved(EMPTY_CARD);
      setViews(null);
      setSaves(null);
      setError(null);
      return;
    }

    if (creating) {
      setCardId(null);
      setDraft(EMPTY_CARD);
      setSaved(EMPTY_CARD);
      setViews(null);
      setSaves(null);
      setError(null);
      setLoading(false);
      return;
    }

    const ac = new AbortController();
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const doc = await cardsCollection(fas).get(routeCardId);
        if (ac.signal.aborted) return;
        if (!doc) {
          setError(t.myCard.notFound);
          setCardId(null);
          setDraft(EMPTY_CARD);
          setSaved(EMPTY_CARD);
          return;
        }

        const { documents } = await cardsCollection(fas).query({
          owner: user.id,
          limit: 100,
          orderBy: 'created_at',
          order: 'desc',
        });
        if (ac.signal.aborted) return;
        if (!documents.some((item) => item.id === routeCardId)) {
          setError(t.myCard.notYours);
          setCardId(null);
          setDraft(EMPTY_CARD);
          setSaved(EMPTY_CARD);
          return;
        }

        const card = cardFromDocument(doc);
        let privateFields: PrivateFields | null = null;
        if (card.hidden.length > 0) {
          try {
            privateFields = await fas.kv.get<PrivateFields>(privateFieldsKey(card.id), {
              signal: ac.signal,
            });
          } catch {
            privateFields = null;
          }
        }
        if (ac.signal.aborted) return;
        const fields = normalizeCard(mergePrivateFields(card, privateFields));
        setCardId(card.id);
        setDraft(fields);
        setSaved(fields);
        try {
          const [viewCount, saveCount] = await Promise.all([
            fas.counters.get(viewsCounterKey(card.id)),
            fas.counters.get(savesCounterKey(card.id)).catch(() => 0),
          ]);
          if (!ac.signal.aborted) {
            setViews(viewCount);
            setSaves(saveCount);
          }
        } catch {
          if (!ac.signal.aborted) {
            setViews(0);
            setSaves(0);
          }
        }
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
  }, [
    user,
    creating,
    routeCardId,
    t.myCard.loadError,
    t.myCard.unknownAppError,
    t.myCard.notFound,
    t.myCard.notYours,
  ]);

  const save = async () => {
    const next = normalizeCard(draft);
    const invalid = validateCard(next, t.validation);
    if (invalid) {
      setPanel('edit');
      toast.show(invalid, { variant: 'error' });
      return;
    }

    setSaving(true);
    setSaveError(null);
    const { publicCard, privateFields } = splitPrivateFields(next);
    let docSaved = false;
    try {
      const cards = cardsCollection(fas);
      let id = cardId;
      if (id) {
        await cards.update(id, publicCard);
      } else {
        const created = await cards.create(publicCard);
        id = cardFromDocument(created).id;
        setCardId(id);
        setViews(0);
        setSaves(0);
      }
      docSaved = true;
      if (next.hidden.length > 0 || Object.keys(privateFields).length > 0) {
        await fas.kv.set(privateFieldsKey(id), privateFields);
      } else {
        await fas.kv.delete(privateFieldsKey(id));
      }
      setDraft(next);
      setSaved(next);
      toast.show(t.myCard.savedToast, { variant: 'success' });
      if (creating) {
        setPanel('share');
        onNavigate(`/my/${encodeURIComponent(id)}`);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : t.myCard.saveError;
      const message = !docSaved
        ? /unknown app/i.test(raw)
          ? t.myCard.unknownAppError
          : raw
        : t.myCard.privateSaveError;
      setSaveError(message);
      toast.show(message, { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const stackHeader = (
    <header className="stack-header">
      <button type="button" className="stack-header__back" onClick={() => onNavigate('/')}
        aria-label={t.myCard.backToList}>
        <Icon name="back" size={24} />
      </button>
      <h1 className="stack-header__title">
        {creating ? t.myCard.createTitle : t.myCard.title}
      </h1>
      {user ? (
        <button
          type="button"
          className="btn btn--primary stack-header__save"
          disabled={!dirty || saving || loading || authLoading}
          onClick={() => void save()}
        >
          {saving ? t.myCard.saving : t.myCard.save}
        </button>
      ) : (
        <span className="stack-header__spacer" aria-hidden="true" />
      )}
    </header>
  );

  if (authLoading) {
    return (
      <div className="app-screen app-screen--stack">
        {stackHeader}
        <div className="app-screen--center">
          <p role="status">{t.myCard.loadingAccount}</p>
          <Spinner />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-screen app-screen--stack">
        {stackHeader}
        <SignIn />
      </div>
    );
  }

  return (
    <div className="app-screen app-screen--stack">
      {stackHeader}

      {loading ? (
        <div className="app-screen--center">
          <p role="status">{t.myCard.loadingCard}</p>
          <Spinner />
        </div>
      ) : null}
      {error || saveError ? (
        <p role="alert" className="form-alert">
          {error || saveError}
        </p>
      ) : null}
      {dirty ? (
        <p className="form-hint" role="status">
          {t.myCard.unsaved}
        </p>
      ) : null}

      {!loading && !error ? (
        <div className="stack-body">
          <div className="editor-switch">
            <button type="button" aria-pressed={panel === 'edit'} onClick={() => setPanel('edit')}>
              {t.cards.edit}
            </button>
            <button type="button" aria-pressed={panel === 'preview'} onClick={() => setPanel('preview')}>
              {t.cards.preview}
            </button>
            {cardId && (
              <button type="button" aria-pressed={panel === 'share'} onClick={() => setPanel('share')}>
                {t.cards.share}
              </button>
            )}
          </div>
          <div hidden={panel !== 'edit'}>
            <CardForm value={draft} onChange={setDraft} disabled={saving} />
          </div>
          {panel === 'preview' && <CardPreview card={draft} views={views} saves={saves} />}
          {panel === 'share' && cardId && (!dirty
            ? <SharePanel cardId={cardId} card={saved} />
            : <p className="form-hint">{t.myCard.saveToRefresh}</p>)}
        </div>
      ) : null}
    </div>
  );
}
