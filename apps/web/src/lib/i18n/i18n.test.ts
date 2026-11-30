import { afterEach, describe, expect, it } from 'vitest';
import { content, currentLocale, getMessages, LOCALES, m, setLocaleSource } from './index.js';

/** Every path of a catalog with the kind of value it holds, functions with their arity. */
function shape(value: unknown, path = ''): string[] {
	if (typeof value === 'function') return [`${path}: function/${value.length}`];
	if (Array.isArray(value)) return [`${path}: array`];
	if (typeof value === 'object' && value !== null) {
		return Object.entries(value).flatMap(([key, child]) => shape(child, `${path}.${key}`));
	}
	return [`${path}: ${typeof value}`];
}

/** Every string of a catalog, the result of its functions included. */
function strings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (typeof value === 'function') {
		// Counts and names, or a date for the diploma.
		const result = value.name === 'date' ? value(new Date(2026, 10, 30)) : value(1, 2);
		return strings(result);
	}
	if (Array.isArray(value)) return value.flatMap(strings);
	if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(strings);
	return [];
}

afterEach(() => setLocaleSource(() => 'fr'));

describe('UI catalogs', () => {
	it('[AC-68] give every French key an English counterpart of the same kind, and no other', () => {
		expect(shape(getMessages('en'))).toEqual(shape(getMessages('fr')));
	});

	it.each(LOCALES)('[AC-68] have no empty string in %s', (locale) => {
		for (const text of strings(getMessages(locale))) expect(text.trim()).not.toBe('');
	});

	it('[AC-69] keep French punctuation out of the English catalog', () => {
		for (const text of strings(getMessages('en'))) {
			// Guillemets and the no-break spaces French typography puts around them.
			expect(text, text).not.toMatch(/[«»\u00a0\u202f]/);
		}
	});

	it('date the diploma the way of each language', () => {
		const date = new Date(2026, 10, 30);
		expect(getMessages('fr').diploma.date(date)).toBe('30 novembre 2026');
		expect(getMessages('en').diploma.date(date)).toBe('November 30, 2026');
	});

	it('[AC-67] lay out the in-app keyboard in AZERTY in French and QWERTY in English', () => {
		expect(getMessages('fr').keyboard.layout[0]).toMatch(/^azerty/);
		expect(getMessages('en').keyboard.layout[0]).toMatch(/^qwerty/);
		for (const locale of LOCALES) {
			const keys = getMessages(locale).keyboard.layout.join('');
			expect([...keys].sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz');
		}
	});
});

describe('current language', () => {
	it('is French until the device says otherwise', () => {
		expect(currentLocale()).toBe('fr');
		expect(m.nav.path).toBe('Parcours');
	});

	it('[AC-65] switches every string and the learning content at once', () => {
		let locale: 'fr' | 'en' = 'fr';
		setLocaleSource(() => locale);
		expect(m.settings.title).toBe('Réglages');
		expect(content.words.вода).toBe('eau');
		locale = 'en';
		expect(m.settings.title).toBe('Settings');
		expect(m.home.lesson(3)).toBe('Lesson 3');
		expect(content.words.вода).toBe('water');
		expect(content.letters.Ж.phonetic).toBe('zh');
		expect(Object.keys(m)).toEqual(Object.keys(getMessages('en')));
	});
});
