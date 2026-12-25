// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { MyCard } from './MyCard';
import { CardList } from './CardList';
import { PublicCard } from './PublicCard';

const { cards, notify } = vi.hoisted(() => ({
  cards: { get: vi.fn(), query: vi.fn(), update: vi.fn() },
  notify: vi.fn(),
}));

vi.mock('../fas', () => ({
  fas: {
    collections: { collection: () => cards },
    counters: { get: async () => 0, increment: async () => 1 },
    kv: { delete: async () => {} },
  },
}));
vi.mock('../fas-capabilities/pwa', () => ({ pwa: { addBusyGuard: vi.fn() } }));
vi.mock('@freeappstore/sdk/hooks', () => {
  const user = { id: 'owner' };
  return { useAuth: () => ({ user, loading: false }) };
});
vi.mock('@freeappstore/sdk/ui', () => ({
  useToast: () => ({ show: notify }),
  useDocumentTitle: vi.fn(),
  Spinner: () => null,
}));

it('saves a card theme and shows it in preview, the reopened editor, wallet and public card', async () => {
  let work = { id: 'work', displayName: 'Alex' };
  const personal = { id: 'personal', displayName: 'Alex', theme: 'teal' };
  cards.get.mockImplementation(async () => work);
  cards.query.mockImplementation(async () => ({ documents: [work, personal] }));
  cards.update.mockImplementation(async (id, data) => { work = { ...data, id }; });

  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const navigate = vi.fn();
  const editor = <MyCard cardId="work" onNavigate={navigate} />;
  const selected = () => host.querySelector<HTMLInputElement>('input[name="theme"]:checked');
  const click = (selector: string) => act(async () => host.querySelector<HTMLElement>(selector)!.click());
  try {
    await act(async () => root.render(editor));
    expect(selected()?.value).toBe('blue');
    await click('input[value="violet"]');
    expect(selected()?.value).toBe('violet');
    await click('.editor-switch button:nth-child(2)');
    expect(host.querySelector('.card-surface')?.getAttribute('data-card-theme')).toBe('violet');
    await click('.stack-header__save');
    expect(cards.update).toHaveBeenCalledWith('work', expect.objectContaining({ theme: 'violet' }));

    await act(async () => root.render(<CardList onNavigate={navigate} />));
    const tiles = host.querySelectorAll<HTMLElement>('.wallet-card');
    expect(Array.from(tiles, (tile) => tile.dataset.cardTheme)).toEqual(['violet', 'teal']);
    await act(async () => root.render(editor));
    expect(selected()?.value).toBe('violet');
    await act(async () => root.render(<PublicCard cardId="work" onNavigate={navigate} onBack={navigate} />));
    expect(host.querySelector('.visitor-card')?.getAttribute('data-card-theme')).toBe('violet');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
