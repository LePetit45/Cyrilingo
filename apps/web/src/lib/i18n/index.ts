// The interface text in the current language (SPEC.md › UI › Languages). French is the reference
// catalog; `m` (UI strings) and `content` (learning content) always read the current language's
// catalog, so a template that reads them follows a language change without a reload.
import { getLearningContent, type LearningContent } from '@cyrilingo/core/content/i18n/index.js';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@cyrilingo/core/locale.js';
import { en } from './locales/en';
import { fr } from './locales/fr';

export { DEFAULT_LOCALE, LOCALES, type Locale };

/** Shape of a UI string catalog. French is the reference locale; other locales must match it. */
export type Messages = typeof fr;

const catalogs: Record<Locale, Messages> = { fr, en };

export function getMessages(locale: Locale): Messages {
	return catalogs[locale];
}

let source: () => Locale = () => DEFAULT_LOCALE;

/**
 * Says where the current language comes from (the device settings). When the source is reactive
 * state, reading `m` or `content` in a template subscribes to it. Until it is set, and at build
 * time, the language is French.
 */
export function setLocaleSource(current: () => Locale): void {
	source = current;
}

export function currentLocale(): Locale {
	return source();
}

/** An object that reads, on every access, the catalog of the current language. */
function following<T extends object>(catalog: (locale: Locale) => T): T {
	const current = () => catalog(source());
	return new Proxy({} as T, {
		get: (_, key) => Reflect.get(current(), key),
		has: (_, key) => Reflect.has(current(), key),
		ownKeys: () => Reflect.ownKeys(current()),
		getOwnPropertyDescriptor: (_, key) => {
			const descriptor = Reflect.getOwnPropertyDescriptor(current(), key);
			return descriptor && { ...descriptor, configurable: true };
		}
	});
}

/** UI strings in the current language. */
export const m: Messages = following(getMessages);

/** Learning content (letter cards, word translations, sections) in the current language. */
export const content: LearningContent = following(getLearningContent);
