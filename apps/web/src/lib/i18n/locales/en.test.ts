import { describe, expect, it } from 'vitest';
import { en } from './en.js';

describe('English catalog', () => {
	it('agrees in number with a count', () => {
		expect(en.lists.wordCount(1)).toBe('1 word');
		expect(en.lists.wordCount(3)).toBe('3 words');
		expect(en.alphabet.learnedCount(1, 30)).toBe('1 letter of 30 learned');
		expect(en.alphabet.learnedCount(6, 30)).toBe('6 letters of 30 learned');
	});

	it('numbers the new lists from the second one', () => {
		expect(en.lists.newListName(1)).toBe('New list');
		expect(en.lists.newListName(2)).toBe('New list 2');
	});

	it('writes the diploma date the American way', () => {
		expect(en.diploma.date(new Date(2026, 0, 15))).toBe('January 15, 2026');
	});
});
