// Helpers shared by the content invariant tests. Not used by the app.
import type { BulgarianLetter } from '../alphabet.js';
import { letterOf, lettersIn } from '../reading.js';
import { LETTERS } from './letters.js';

export { normalizeLatin } from '../reading.js';

/**
 * Whether `latin` (lowercase ASCII) spells `cyrillic` by picking one variant per letter, among
 * the spellings accepted in typed answers (spec §5.3) unless others are given. Characters that
 * are not Bulgarian letters never match.
 */
export function isSpelledBy(
	cyrillic: string,
	latin: string,
	spellings: (letter: BulgarianLetter) => readonly string[] = (letter) => LETTERS[letter].accepted
): boolean {
	const [first, ...rest] = cyrillic;
	if (first === undefined) return latin === '';
	const letter = letterOf(first);
	if (!letter) return false;
	return spellings(letter).some(
		(variant) =>
			latin.startsWith(variant) &&
			isSpelledBy(rest.join(''), latin.slice(variant.length), spellings)
	);
}

/** The Bulgarian letters used in a text, uppercase. */
export const cyrillicLettersIn = lettersIn;
