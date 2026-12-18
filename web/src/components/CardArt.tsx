import { Icon } from './Icon';

/** Fine printed lines shared by the wallet cards, cover and empty states. */
export function CardWaves() {
  return (
    <svg className="card-waves" aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="none"
      fill="none" stroke="currentColor" strokeWidth=".85">
      {Array.from({ length: 32 }, (_, i) => (
        <path key={i} d={`M-10 ${112 + i * 4} C115 ${260 - i * 3}, 180 ${202 - i * 7}, 330 ${-32 + i * 6}`} />
      ))}
    </svg>
  );
}

export function CardArt({ history = false }: { history?: boolean }) {
  return (
    <div className="card-art" aria-hidden="true">
      <div className="card-art__sheet card-art__rear" />
      <div className="card-art__sheet card-art__front">
        <CardWaves />
        <svg viewBox="0 0 240 144" fill="currentColor">
          <circle cx="42" cy="43" r="22" opacity=".22" />
          <circle cx="42" cy="37" r="7" />
          <path d="M29 55c0-14 26-14 26 0a18 18 0 0 1-26 0Z" />
          <rect x="21" y="86" width="98" height="8" rx="4" />
          <rect x="21" y="104" width="63" height="6" rx="3" opacity=".55" />
          <path d="M199 28q4 6 0 12m5-15q6 9 0 18m5-21q8 12 0 24m5-27q10 15 0 30"
            fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>
      <div className="card-art__badge"><Icon name={history ? 'history' : 'qr'} size={46} /></div>
      <svg className="card-art__stars" viewBox="0 0 340 230" fill="currentColor">
        <path d="M36 28q1 13 13 14-12 1-13 14-1-13-13-14 12-1 13-14Z" />
        <path d="M301 50q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10ZM70 202l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" opacity=".65" />
        <circle cx="55" cy="23" r="3" /><circle cx="314" cy="145" r="4" opacity=".55" />
      </svg>
    </div>
  );
}
