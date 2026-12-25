// @vitest-environment happy-dom
import { expect, it, beforeEach } from 'vitest';
import { clearHistory, filterHistory, listHistory, recordHistoryView, removeHistoryEntry } from './history';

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

it('filters history entries by name or company (case-insensitive)', () => {
  recordHistoryView({
    id: 'a',
    displayName: 'Alex Rivera',
    headline: 'Designer',
    company: 'Studio North',
    photo: '',
    viewedAt: 100,
  });
  recordHistoryView({
    id: 'b',
    displayName: 'Bea Chen',
    headline: 'Engineer',
    company: 'Acme Labs',
    photo: '',
    viewedAt: 200,
  });

  const entries = listHistory();
  expect(filterHistory(entries, '')).toHaveLength(2);
  expect(filterHistory(entries, '   ')).toHaveLength(2);
  expect(filterHistory(entries, 'alex').map((e) => e.id)).toEqual(['a']);
  expect(filterHistory(entries, 'ACME').map((e) => e.id)).toEqual(['b']);
  expect(filterHistory(entries, 'unknown')).toEqual([]);
});
