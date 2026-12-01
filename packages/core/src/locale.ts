// Interface languages (SPEC.md › UI › Languages). The language is a device setting: what
// depends on it (UI text, learning content, phonetic transliteration, keyboard layout) is looked
// up by language; nothing in the API or the database depends on it.

/** Languages of the interface, French first: it is the reference catalog. */
export const LOCALES = ['fr', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

/** The language when the browser asks for none of the supported ones. */
export const DEFAULT_LOCALE: Locale = 'fr';

export function isLocale(value: unknown): value is Locale {
	return LOCALES.some((locale) => locale === value);
}

/**
 * The interface language for a browser's preferred languages (`navigator.languages`, most
 * preferred first): the first one supported, whatever its region (« en-GB » → English), else
 * French.
 */
export function preferredLocale(languages: readonly string[]): Locale {
	for (const language of languages) {
		const primary = language.split('-')[0].toLowerCase();
		if (isLocale(primary)) return primary;
	}
	return DEFAULT_LOCALE;
}
