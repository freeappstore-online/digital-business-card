import { useRef, useState, type ChangeEvent } from 'react';
import {
  CARD_THEMES,
  HIDEABLE_FIELDS,
  type BusinessCard,
  type HideableField,
} from '../lib/card';
import { useI18n } from '../lib/i18n';
import { compressProfilePhoto } from '../lib/photo';
import { CardWaves } from './CardArt';
import { Icon } from './Icon';

type CardFormProps = {
  value: BusinessCard;
  onChange: (next: BusinessCard) => void;
  disabled?: boolean;
};

type TextFieldKey = Exclude<keyof BusinessCard, 'photo' | 'hidden' | 'theme'>;

const HIDEABLE = new Set<string>(HIDEABLE_FIELDS);

type FieldDef = {
  key: TextFieldKey;
  type?: string;
  autoComplete?: string;
  multiline?: boolean;
  full?: boolean;
};

const CORE_FIELDS: FieldDef[] = [
  { key: 'displayName', autoComplete: 'name' },
  { key: 'location', autoComplete: 'address-level2' },
  { key: 'headline' },
  { key: 'company', autoComplete: 'organization' },
  { key: 'email', type: 'email', autoComplete: 'email' },
  { key: 'phone', type: 'tel', autoComplete: 'tel' },
  { key: 'website', type: 'url', full: true },
  { key: 'bio', multiline: true, full: true },
];

const SOCIAL_FIELDS: FieldDef[] = [
  { key: 'linkedin', type: 'url' },
  { key: 'x', type: 'url' },
  { key: 'github', type: 'url' },
  { key: 'instagram' },
  { key: 'whatsapp' },
  { key: 'wechat' },
  { key: 'telegram' },
];

export function CardForm({ value, onChange, disabled }: CardFormProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const filledSocialCount = SOCIAL_FIELDS.filter((f) => value[f.key].trim().length > 0).length;

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const dataUrl = await compressProfilePhoto(file);
      onChange({ ...value, photo: dataUrl });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : t.form.photoError);
    } finally {
      setPhotoBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleHidden = (field: HideableField, hide: boolean) => {
    const next = hide ? [...value.hidden, field] : value.hidden.filter((item) => item !== field);
    onChange({ ...value, hidden: HIDEABLE_FIELDS.filter((item) => next.includes(item)) });
  };

  const renderField = (field: FieldDef) => {
    const id = `card-${field.key}`;
    const copy = t.form.fields[field.key];
    const common = {
      id,
      name: field.key,
      disabled,
      value: value[field.key],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ ...value, [field.key]: event.currentTarget.value }),
      placeholder: copy.placeholder,
      autoComplete: field.autoComplete,
    };

    return (
      <div
        key={field.key}
        className={field.full ? 'card-form__field card-form__field--full' : 'card-form__field'}
      >
        <div className="card-form__label-row">
          <label htmlFor={id}>{copy.label}</label>
          {HIDEABLE.has(field.key) ? (
            <label className="card-form__hide">
              <input
                type="checkbox"
                disabled={disabled}
                checked={value.hidden.includes(field.key as HideableField)}
                onChange={(event) => toggleHidden(field.key as HideableField, event.currentTarget.checked)}
                aria-label={t.form.hideFieldAria(copy.label)}
              />
              <span aria-hidden="true">{t.form.hideField}</span>
            </label>
          ) : null}
        </div>
        {field.multiline ? (
          <textarea {...common} rows={2} />
        ) : (
          <input {...common} type={field.type ?? 'text'} />
        )}
      </div>
    );
  };

  return (
    <div className="card-form">
      <div className="photo-picker" data-card-theme={value.theme}>
        {value.photo ? (
          <img
            src={value.photo}
            alt={t.form.photoPreviewAlt(value.displayName)}
            className="photo-picker__thumb"
          />
        ) : (
          <div className="photo-picker__placeholder" aria-hidden="true">
            {(value.displayName.trim()[0] || '?').toUpperCase()}
          </div>
        )}
        <div className="photo-picker__controls">
          <input
            ref={fileInputRef}
            id="card-photo"
            type="file"
            accept="image/*"
            disabled={disabled || photoBusy}
            onChange={(event) => void handlePhotoChange(event)}
            hidden
            aria-label={t.form.photoLabel}
          />
          <button
            type="button"
            className="btn"
            disabled={disabled || photoBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Icon name="camera" size={18} />
            {value.photo ? t.form.changePhoto : t.form.uploadPhoto}
          </button>
          {value.photo ? (
            <button
              type="button"
              className="btn"
              disabled={disabled || photoBusy}
              onClick={() => {
                setPhotoError(null);
                onChange({ ...value, photo: '' });
              }}
            >
              {t.form.removePhoto}
            </button>
          ) : null}
        </div>
      </div>
      {photoError ? (
        <p role="alert" className="form-alert">
          {photoError}
        </p>
      ) : null}

      <fieldset className="theme-picker" disabled={disabled}>
        <legend className="theme-picker__label">
          {t.form.themeLabel}
          <span aria-hidden="true">{t.form.themes[value.theme]}</span>
        </legend>
        <div className="theme-picker__swatches">
          {CARD_THEMES.map((theme) => (
            <label key={theme} className="theme-option" data-card-theme={theme} title={t.form.themes[theme]}>
              <input
                type="radio"
                name="theme"
                value={theme}
                checked={value.theme === theme}
                onChange={() => onChange({ ...value, theme })}
              />
              <span className="theme-swatch">
                <CardWaves />
                <span className="sr-only">{t.form.themes[theme]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="card-form__grid">{CORE_FIELDS.map(renderField)}</div>
      <p className="form-hint">{t.form.hideHint}</p>

      <details className="card-form__section" open={filledSocialCount > 0}>
        <summary className="card-form__summary">
          {t.form.socialLinksSection(filledSocialCount)}
        </summary>
        <div className="card-form__grid card-form__grid--social">
          {SOCIAL_FIELDS.map(renderField)}
        </div>
      </details>
    </div>
  );
}
