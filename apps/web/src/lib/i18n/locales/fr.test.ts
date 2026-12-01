import { describe, expect, it } from 'vitest';
import { currentLocale, getMessages, m } from '../index.js';
import { fr } from './fr.js';

/** Every message of a catalog with its path, functions called with sample arguments. */
function messages(node: unknown, path = ''): [string, unknown][] {
	if (typeof node === 'function') {
		const args = Array.from({ length: node.length }, () =>
			path.endsWith('.date') ? new Date(2026, 0, 15) : 2
		);
		return [[path, node(...args)]];
	}
	if (node && typeof node === 'object') {
		return Object.entries(node).flatMap(([key, child]) => messages(child, `${path}.${key}`));
	}
	return [[path, node]];
}

describe('French catalog', () => {
	it('is the catalog of the app until another language is chosen', () => {
		expect(currentLocale()).toBe('fr');
		expect(getMessages('fr')).toBe(fr);
		expect(m.app.tagline).toBe(fr.app.tagline);
	});

	it('only holds non-empty text, messages with arguments included', () => {
		const entries = messages(fr);
		expect(entries.length).toBeGreaterThan(100);
		for (const [path, text] of entries) {
			expect(typeof text, path).toBe('string');
			expect((text as string).trim(), path).not.toBe('');
		}
	});

	it('agrees in number with a count', () => {
		expect(fr.lists.wordCount(1)).toBe('1 mot');
		expect(fr.lists.wordCount(3)).toBe('3 mots');
		expect(fr.alphabet.learnedCount(1, 30)).toBe('1 lettre apprise sur 30');
		expect(fr.alphabet.learnedCount(6, 30)).toBe('6 lettres apprises sur 30');
	});

	it('numbers the new lists from the second one', () => {
		expect(fr.lists.newListName(1)).toBe('Nouvelle liste');
		expect(fr.lists.newListName(2)).toBe('Nouvelle liste 2');
	});

	it('writes the diploma date the French way', () => {
		expect(fr.diploma.date(new Date(2026, 0, 15))).toBe('15 janvier 2026');
	});
});
