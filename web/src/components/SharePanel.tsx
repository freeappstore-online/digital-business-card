import { useToast } from '@freeappstore/sdk/ui';
import { downloadVCard, publicCardUrl, splitPrivateFields, type BusinessCard } from '../lib/card';
import { useI18n } from '../lib/i18n';
import { QrCode } from '../lib/QrCode';
import { downloadQrPng } from '../lib/qrPng';
import { Icon } from './Icon';

type SharePanelProps = {
  cardId: string;
  card: BusinessCard;
};

export function SharePanel({ cardId, card }: SharePanelProps) {
  const { t } = useI18n();
  const toast = useToast();
  const url = publicCardUrl(cardId);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.show(t.share.copiedToast, { variant: 'success' });
    } catch {
      toast.show(t.share.copyFailedToast, { variant: 'error' });
    }
  };

  const downloadQr = async () => {
    try {
      await downloadQrPng(url, card.displayName);
      toast.show(t.share.qrDownloaded, { variant: 'success' });
    } catch {
      toast.show(t.share.qrDownloadFailed, { variant: 'error' });
    }
  };

  const shareNative = async () => {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({
        title: card.displayName,
        text: t.share.shareText(card.displayName),
        url,
      });
    } catch {
      // User cancelled share sheet — ignore.
    }
  };

  return (
    <section className="share-panel" aria-labelledby="share-title">
      <h2 id="share-title">{t.share.title}</h2>

      <div className="share-panel__qr">
        <QrCode value={url} label={t.share.qrAlt(card.displayName)} className="share-panel__qr-svg" />
      </div>

      <div className="share-panel__actions">
        <button type="button" className="btn btn--primary" onClick={() => void copyLink()}>
          <Icon name="copy" size={18} /> {t.share.copyLink}
        </button>
        <button type="button" className="btn" onClick={() => void shareNative()}>
          <Icon name="share" size={18} /> {t.share.share}
        </button>
        <button type="button" className="btn" onClick={() => downloadVCard(splitPrivateFields(card).publicCard, url)}>
          <Icon name="addContact" size={18} /> {t.share.downloadVCard}
        </button>
        <button type="button" className="btn" onClick={() => void downloadQr()}>
          <Icon name="qr" size={18} /> {t.share.downloadQr}
        </button>
      </div>
    </section>
  );
}
