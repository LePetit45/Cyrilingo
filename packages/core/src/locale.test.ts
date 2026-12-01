import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, isLocale, preferredLocale } from './locale.js';

describe('preferredLocale', () => {
	it('[AC-66] follows the browser language when it is supported, whatever its region', () => {
		expect(preferredLocale(['en-US', 'fr'])).toBe('en');
		expect(preferredLocale(['EN-gb'])).toBe('en');
		expect(preferredLocale(['fr-CA', 'en'])).toBe('fr');
	});

	it('[AC-66] takes the first supported language of the list, else French', () => {
		expect(preferredLocale(['de-DE', 'en'])).toBe('en');
		expect(preferredLocale(['de-DE', 'bg'])).toBe('fr');
		expect(preferredLocale([])).toBe('fr');
		expect(DEFAULT_LOCALE).toBe('fr');
	});
});

describe('isLocale', () => {
	it('knows the supported languages only', () => {
		expect(isLocale('fr')).toBe(true);
		expect(isLocale('en')).toBe(true);
		expect(isLocale('de')).toBe(false);
		expect(isLocale(undefined)).toBe(false);
	});
});
