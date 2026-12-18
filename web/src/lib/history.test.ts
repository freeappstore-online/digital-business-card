// @vitest-environment happy-dom
import { expect, it, beforeEach } from 'vitest';
import { clearHistory, listHistory, recordHistoryView, removeHistoryEntry } from './history';

beforeEach(() => {
  clearHistory();
});

it('records and dedupes viewed cards with newest first', () => {
  recordHistoryView({
    id: 'a',
    displayName: 'Alex',
    headline: 'Designer',
    company: 'Studio',
    photo: '',
    viewedAt: 100,
  });
  recordHistoryView({
    id: 'b',
    displayName: 'Bea',
    headline: '',
    company: '',
    photo: '',
    viewedAt: 200,
  });
  recordHistoryView({
    id: 'a',
    displayName: 'Alex Rivera',
    headline: 'Designer',
    company: 'Studio',
    photo: '',
    viewedAt: 300,
  });

  const entries = listHistory();
  expect(entries.map((item) => item.id)).toEqual(['a', 'b']);
  expect(entries[0].displayName).toBe('Alex Rivera');
});

it('removes a single history entry', () => {
  recordHistoryView({
    id: 'a',
    displayName: 'Alex',
    headline: '',
    company: '',
    photo: '',
  });
  removeHistoryEntry('a');
  expect(listHistory()).toEqual([]);
});
