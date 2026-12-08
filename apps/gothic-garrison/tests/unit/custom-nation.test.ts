import { describe, expect, it } from 'vitest';
import emojiData from 'unicode-emoji-json/data-by-emoji.json';
import { buildEmojiIndex, searchEmoji } from '../../src/lib/emoji-search';
import { createUnitDoc, normalizeCustomFlag, toSummary, unitFlag } from '../../src/lib/unit/types';

describe('normalizeCustomFlag', () => {
  it('returns null for empty input', () => {
    expect(normalizeCustomFlag('')).toBeNull();
    expect(normalizeCustomFlag('   ')).toBeNull();
  });

  it('keeps emoji (including multi-codepoint ones)', () => {
    expect(normalizeCustomFlag(' 🏴‍☠️ ')).toBe('🏴‍☠️');
    expect(normalizeCustomFlag('🐺')).toBe('🐺');
  });

  it('accepts http(s) image links', () => {
    expect(normalizeCustomFlag('https://example.com/flag.png')).toBe('https://example.com/flag.png');
    expect(normalizeCustomFlag('HTTP://example.com/a.svg')).toBe('http://example.com/a.svg');
  });

  it('rejects other schemes and bare paths', () => {
    expect(normalizeCustomFlag('javascript:alert(1)//')).toBeNull();
    expect(normalizeCustomFlag('data:image/png;base64,AAAA/')).toBeNull();
    expect(normalizeCustomFlag('/flags/france.svg')).toBeNull();
    expect(normalizeCustomFlag('https://')).toBeNull();
  });

  it('treats words as a search, not a flag', () => {
    expect(normalizeCustomFlag('wolf')).toBeNull();
    expect(normalizeCustomFlag('wolf 🐺')).toBeNull();
  });

  it('caps length', () => {
    expect([...normalizeCustomFlag('🐺'.repeat(50))!]).toHaveLength(16);
  });
});

describe('unitFlag', () => {
  const nations = [{ id: 'fr', flag: '/flags/france.svg' }];

  it('uses the reference nation flag for normal units', () => {
    expect(unitFlag({ nationId: 'fr' }, nations)).toBe('/flags/france.svg');
    expect(unitFlag({ nationId: null }, nations)).toBeNull();
  });

  it('uses the custom flag for custom units, even if null', () => {
    expect(unitFlag({ nationId: null, customNation: { flag: '🐺' } }, nations)).toBe('🐺');
    expect(unitFlag({ nationId: null, customNation: { flag: null } }, nations)).toBeNull();
  });
});

describe('toSummary', () => {
  it('carries the custom nation through to the unit list', () => {
    const doc = createUnitDoc('Ghent');
    doc.nationName = 'Free Company of Ghent';
    doc.customNation = { flag: '🦁' };
    const s = toSummary(doc);
    expect(s.nationName).toBe('Free Company of Ghent');
    expect(s.customNation).toEqual({ flag: '🦁' });
  });

  it('omits customNation for normal units', () => {
    expect('customNation' in toSummary(createUnitDoc())).toBe(false);
  });
});

describe('searchEmoji', () => {
  const index = buildEmojiIndex(emojiData as Record<string, { name: string; group: string }>);

  it('finds animals by name, exact match first', () => {
    expect(searchEmoji(index, 'wolf')[0].emoji).toBe('🐺');
    expect(searchEmoji(index, 'Lion')[0].emoji).toBe('🦁');
  });

  it('finds country flags with multi-word queries', () => {
    expect(searchEmoji(index, 'flag france').map((e) => e.emoji)).toContain('🇫🇷');
    expect(searchEmoji(index, 'flag: France')[0].emoji).toBe('🇫🇷');
  });

  it('ranks names starting with the query above other matches', () => {
    const names = searchEmoji(index, 'skull').map((e) => e.name);
    expect(names.slice(0, 2)).toEqual(['skull', 'skull and crossbones']);
  });

  it('returns nothing for empty or unmatched queries, and respects the limit', () => {
    expect(searchEmoji(index, '  ')).toEqual([]);
    expect(searchEmoji(index, 'zzzqqq')).toEqual([]);
    expect(searchEmoji(index, 'flag', 10)).toHaveLength(10);
  });

  it('leaves out skin-tone components', () => {
    expect(index.some((e) => e.emoji === '🏻')).toBe(false);
  });
});
