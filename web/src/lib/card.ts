import type { FreeAppStore } from '@freeappstore/sdk';
import { MESSAGES, type Locale } from './i18n';
import { MAX_PHOTO_DATA_URL_LENGTH } from './photo';

export const CARDS_COLLECTION = 'cards';

/** Fields an owner may hide from the public card and vCard. */
export const HIDEABLE_FIELDS = [
  'email',
  'phone',
  'website',
  'location',
  'whatsapp',
  'wechat',
  'telegram',
] as const;

export type HideableField = (typeof HIDEABLE_FIELDS)[number];

export const CARD_THEMES = ['blue', 'teal', 'violet', 'sunset', 'slate'] as const;

export type CardTheme = (typeof CARD_THEMES)[number];

export type BusinessCard = {
  displayName: string;
  headline: string;
  company: string;
  photo: string;
  email: string;
  phone: string;
  website: string;
  location: string;
  bio: string;
  linkedin: string;
  x: string;
  github: string;
  instagram: string;
  whatsapp: string;
  wechat: string;
  telegram: string;
  /** Visual color theme preset for the card banner and wallet tile. */
  theme: CardTheme;
  /** Fields hidden from the public card. Their values are never stored in the public document. */
  hidden: HideableField[];
};

export type CardDocument = BusinessCard & { id: string };

export const EMPTY_CARD: BusinessCard = {
  displayName: '',
  headline: '',
  company: '',
  photo: '',
  email: '',
  phone: '',
  website: '',
  location: '',
  bio: '',
  linkedin: '',
  x: '',
  github: '',
  instagram: '',
  whatsapp: '',
  wechat: '',
  telegram: '',
  theme: 'blue',
  hidden: [],
};

const MAX_BIO = 500;
const MAX_FIELD = 120;

export function cardsCollection(app: FreeAppStore) {
  return app.collections.collection(CARDS_COLLECTION, { visibility: 'public-read' });
}

export function viewsCounterKey(cardId: string): string {
  return `card-views:${cardId}`;
}

export function savesCounterKey(cardId: string): string {
  return `card-saves:${cardId}`;
}

export function privateFieldsKey(cardId: string): string {
  return `card-private:${cardId}`;
}

export function publicCardPath(cardId: string): string {
  return `/c/${encodeURIComponent(cardId)}`;
}

export function publicCardUrl(cardId: string): string {
  return `${window.location.origin}${publicCardPath(cardId)}`;
}

export function normalizeCard(input: Partial<BusinessCard>): BusinessCard {
  const trim = (value: unknown, max = MAX_FIELD) =>
    typeof value === 'string' ? value.trim().slice(0, max) : '';

  return {
    displayName: trim(input.displayName),
    headline: trim(input.headline),
    company: trim(input.company),
    photo: typeof input.photo === 'string' ? input.photo.trim() : '',
    email: trim(input.email),
    phone: trim(input.phone),
    website: trim(input.website, 200),
    location: trim(input.location),
    bio: trim(input.bio, MAX_BIO),
    linkedin: trim(input.linkedin, 200),
    x: trim(input.x, 200),
    github: trim(input.github, 200),
    instagram: trim(input.instagram, 200),
    whatsapp: trim(input.whatsapp, 200),
    wechat: trim(input.wechat, 64),
    telegram: trim(input.telegram, 200),
    theme: CARD_THEMES.find((theme) => theme === input.theme) ?? EMPTY_CARD.theme,
    hidden: normalizeHidden(input.hidden),
  };
}

function normalizeHidden(value: unknown): HideableField[] {
  if (!Array.isArray(value)) return [];
  return HIDEABLE_FIELDS.filter((field) => value.includes(field));
}

export type PrivateFields = Partial<Record<HideableField, string>>;

/** Split a card into the public document and the owner-only values of hidden fields. */
export function splitPrivateFields(card: BusinessCard): {
  publicCard: BusinessCard;
  privateFields: PrivateFields;
} {
  const publicCard: BusinessCard = { ...card };
  const privateFields: PrivateFields = {};
  for (const field of card.hidden) {
    if (card[field]) privateFields[field] = card[field];
    publicCard[field] = '';
  }
  return { publicCard, privateFields };
}

/** Re-attach owner-only values to a public document. */
export function mergePrivateFields(card: BusinessCard, privateFields: PrivateFields | null): BusinessCard {
  if (!privateFields) return card;
  const merged: BusinessCard = { ...card };
  for (const field of card.hidden) {
    const value = privateFields[field];
    if (typeof value === 'string') merged[field] = value;
  }
  return merged;
}

/** Copy an owner's card without reusing its id, counters or private storage key. */
export async function duplicateCard(app: FreeAppStore, source: CardDocument, suffix: string) {
  const cards = cardsCollection(app);
  const original = normalizeCard(source);
  const name = original.displayName.slice(0, MAX_FIELD - suffix.length).trimEnd();
  original.displayName = `${name}${suffix}`;
  const hiddenValues = original.hidden.length
    ? await app.kv.get<PrivateFields>(privateFieldsKey(source.id))
    : null;
  if (original.hidden.length && !hiddenValues) throw new Error('Private fields unavailable');

  const { publicCard, privateFields } = splitPrivateFields(mergePrivateFields(original, hiddenValues));
  const created = await cards.create(publicCard);
  const card = { ...publicCard, id: created.id };
  if (original.hidden.length) {
    try {
      await app.kv.set(privateFieldsKey(card.id), privateFields);
    } catch (error) {
      // The two stores are not transactional. Only roll back the new document.
      try {
        await cards.delete(card.id);
      } catch {
        return { card, privateSaveFailed: true };
      }
      throw error;
    }
  }
  return { card, privateSaveFailed: false };
}

export function resolveInstagramUrl(value: string): string | null {
  if (!value) return null;
  if (value.includes('://')) return isHttpUrl(value) ? value : null;
  const handle = value.replace(/^@/, '');
  return /^[a-zA-Z0-9._]{1,30}$/.test(handle) ? `https://instagram.com/${handle}` : null;
}

export function resolveTelegramUrl(value: string): string | null {
  if (!value) return null;
  if (value.includes('://')) return isHttpUrl(value) ? value : null;
  const handle = value.replace(/^@/, '');
  return /^[a-zA-Z0-9_]{3,32}$/.test(handle) ? `https://t.me/${handle}` : null;
}

export function resolveWhatsAppUrl(value: string): string | null {
  if (!value) return null;
  if (value.includes('://')) return isHttpUrl(value) ? value : null;
  if (!/^[+\d\s().-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 6 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}

export type ValidationMessages = {
  nameRequired: string;
  invalidEmail: string;
  invalidUrl: (label: string) => string;
  invalidInstagram: string;
  invalidWhatsApp: string;
  invalidTelegram: string;
  invalidPhoto: string;
};

const DEFAULT_VALIDATION: ValidationMessages = {
  nameRequired: 'Add your name.',
  invalidEmail: 'Enter a valid email, or leave it blank.',
  invalidUrl: (label: string) => `${label} must start with https://`,
  invalidInstagram: 'Instagram must be a @handle or https:// URL.',
  invalidWhatsApp: 'WhatsApp must be a phone number (with country code) or https://wa.me/… URL.',
  invalidTelegram: 'Telegram must be a @username or https://t.me/… URL.',
  invalidPhoto: 'Profile photo is invalid or too large.',
};

export function validateCard(
  card: BusinessCard,
  messages: ValidationMessages = DEFAULT_VALIDATION,
): string | null {
  if (!card.displayName) return messages.nameRequired;
  if (card.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(card.email)) {
    return messages.invalidEmail;
  }
  for (const [label, value] of [
    ['Website', card.website],
    ['LinkedIn', card.linkedin],
    ['X', card.x],
    ['GitHub', card.github],
  ] as const) {
    if (value && !isHttpUrl(value)) {
      return messages.invalidUrl(label);
    }
  }
  if (card.instagram && !resolveInstagramUrl(card.instagram)) {
    return messages.invalidInstagram;
  }
  if (card.whatsapp && !resolveWhatsAppUrl(card.whatsapp)) {
    return messages.invalidWhatsApp;
  }
  if (card.telegram && !resolveTelegramUrl(card.telegram)) {
    return messages.invalidTelegram;
  }
  if (card.photo && !isValidPhotoDataUrl(card.photo)) {
    return messages.invalidPhoto;
  }
  return null;
}

function isValidPhotoDataUrl(value: string): boolean {
  if (value.length > MAX_PHOTO_DATA_URL_LENGTH) return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function toVCard(card: BusinessCard, pageUrl?: string): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCard(card.displayName)}`,
  ];
  if (card.headline || card.company) {
    lines.push(`TITLE:${escapeVCard(card.headline)}`);
    lines.push(`ORG:${escapeVCard(card.company)}`);
  }
  if (card.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(card.phone)}`);
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(card.email)}`);
  if (card.website) lines.push(`URL:${escapeVCard(card.website)}`);
  if (card.location) lines.push(`ADR;TYPE=WORK:;;${escapeVCard(card.location)};;;;`);
  if (card.linkedin) lines.push(`URL;TYPE=LinkedIn:${escapeVCard(card.linkedin)}`);
  if (card.x) lines.push(`URL;TYPE=X:${escapeVCard(card.x)}`);
  if (card.github) lines.push(`URL;TYPE=GitHub:${escapeVCard(card.github)}`);
  const igUrl = resolveInstagramUrl(card.instagram);
  if (igUrl) lines.push(`URL;TYPE=Instagram:${escapeVCard(igUrl)}`);
  const waUrl = resolveWhatsAppUrl(card.whatsapp);
  if (waUrl) lines.push(`URL;TYPE=WhatsApp:${escapeVCard(waUrl)}`);
  const tgUrl = resolveTelegramUrl(card.telegram);
  if (tgUrl) lines.push(`URL;TYPE=Telegram:${escapeVCard(tgUrl)}`);
  if (card.wechat) lines.push(`X-SOCIALPROFILE;TYPE=WeChat:${escapeVCard(card.wechat)}`);
  if (card.photo) {
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(card.photo);
    if (match) {
      lines.push(`PHOTO;ENCODING=b;TYPE=${match[1].toUpperCase()}:${match[2]}`);
    }
  }
  if (card.bio) lines.push(`NOTE:${escapeVCard(card.bio)}`);
  if (pageUrl) lines.push(`URL;TYPE=Profile:${escapeVCard(pageUrl)}`);
  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

function escapeVCard(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadVCard(card: BusinessCard, pageUrl?: string): void {
  const blob = new Blob([toVCard(card, pageUrl)], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = card.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
  anchor.href = url;
  anchor.download = `${slug}.vcf`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function cardFromDocument(doc: Record<string, unknown> & { id: string }): CardDocument {
  return { id: doc.id, ...normalizeCard(doc as Partial<BusinessCard>) };
}
