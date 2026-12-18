import { fas } from '../fas';
import { useI18n } from '../lib/i18n';
import { CardArt } from './CardArt';

export function SignIn() {
  const { t } = useI18n();
  return (
    <div className="empty-state">
      <CardArt />
      <h2>{t.cards.welcome}</h2>
      <p>{t.myCard.signInDescription}</p>
      <div className="sign-in-actions">
        <button className="btn btn--primary" type="button" onClick={() => fas.auth.signIn('github')}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.9 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6a4.7 4.7 0 0 1 1.3-3.2c-.1-.3-.6-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.9.1 3.2.8.9 1.3 2 1.3 3.3 0 4.6-2.8 5.6-5.5 5.9.5.4.8 1.1.8 2.2V23c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z" />
          </svg>
          {t.cards.signIn('GitHub')}
        </button>
        <button className="btn" type="button" onClick={() => fas.auth.signIn('google')}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
            <path fill="#4285f4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.33v2.77h3.57c2.09-1.93 3.29-4.75 3.29-8.11Z" />
            <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77a6.58 6.58 0 0 1-9.89-3.45H2.13v2.85A11 11 0 0 0 12 23Z" />
            <path fill="#fbbc05" d="M5.82 14.12a6.6 6.6 0 0 1 0-4.24V7.03H2.13a11 11 0 0 0 0 9.94Z" />
            <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.87 6.03l3.69 2.85A6.56 6.56 0 0 1 12 5.38Z" />
          </svg>
          {t.cards.signIn('Google')}
        </button>
      </div>
    </div>
  );
}
