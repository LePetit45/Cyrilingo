import type { BulgarianLetter } from '../../alphabet.js';
import type { Locale } from '../../locale.js';
import type { Word } from '../corpus.js';
import type { SectionId } from '../types.js';
import { en } from './en.js';
import { fr } from './fr.js';

export { DEFAULT_LOCALE, LOCALES, type Locale } from '../../locale.js';

export interface SectionText {
	title: string;
	intro: string;
}

/** Learner-facing text of a letter discovery card (spec §5.1). */
export interface LetterText {
	/**
	 * Phonetic transliteration for speakers of this locale: the reference sound taught (spec §3.4).
	 * For a letter taught as a combination (Ь → ьо), it spells the whole combination.
	 */
	phonetic: string;
	/** How to pronounce the reference sound, with familiar example words. */
	sound: string;
	/** Pronunciation nuances and other remarks that are not taught in the MVP (spec §3.3). */
	note?: string;
}

/**
 * Learning content of one locale (spec §10.2). French is the reference; every locale implements
 * this type, so a missing letter or word translation is a compile error.
 */
export interface LearningContent {
	sections: Readonly<Record<SectionId, SectionText>>;
	letters: Readonly<Record<BulgarianLetter, LetterText>>;
	/** Translation of every corpus word, shown after a reading answer (spec §5.3). */
	words: Readonly<Record<Word, string>>;
}

const catalogs: Record<Locale, LearningContent> = { fr, en };

export function getLearningContent(locale: Locale): LearningContent {
	return catalogs[locale];
}
