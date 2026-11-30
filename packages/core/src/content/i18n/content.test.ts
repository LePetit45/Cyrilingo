import { describe, expect, it } from 'vitest';
import { BULGARIAN_ALPHABET, toLowercase } from '../../alphabet.js';
import { lessonIntroducing, lettersKnownIn } from '../course.js';
import { WORDS, type Word } from '../corpus.js';
import { LETTERS } from '../letters.js';
import { cyrillicLettersIn, isSpelledBy, normalizeLatin } from '../testing.js';
import { SECTION_IDS } from '../types.js';
import { getLearningContent, LOCALES } from './index.js';

describe.each(LOCALES)('learning content (%s)', (locale) => {
	const content = getLearningContent(locale);

	it('has a title and an intro for every section, without Cyrillic', () => {
		for (const id of SECTION_IDS) {
			const { title, intro } = content.sections[id];
			expect(title.trim()).not.toBe('');
			expect(intro.trim()).not.toBe('');
			expect(cyrillicLettersIn(title + intro)).toEqual([]);
		}
	});

	it('has a sound for every letter', () => {
		for (const letter of BULGARIAN_ALPHABET) {
			expect(content.letters[letter].sound.trim()).not.toBe('');
		}
	});

	it("teaches a phonetic transliteration that is one of the language's own spellings", () => {
		for (const letter of BULGARIAN_ALPHABET) {
			const cyrillic = LETTERS[letter].taughtAs ?? toLowercase(letter);
			const phonetic = normalizeLatin(content.letters[letter].phonetic);
			const own = (other: typeof letter) => LETTERS[other].spellings[locale];
			expect(isSpelledBy(cyrillic, phonetic, own), `${letter} → ${phonetic}`).toBe(true);
		}
	});

	it('teaches a different phonetic transliteration for each letter, so choices never repeat', () => {
		const phonetics = BULGARIAN_ALPHABET.map((letter) => content.letters[letter].phonetic);
		expect(new Set(phonetics).size).toBe(phonetics.length);
	});

	it('only quotes letters known by the lesson introducing the letter', () => {
		for (const letter of BULGARIAN_ALPHABET) {
			const { sound, note = '' } = content.letters[letter];
			const known = lettersKnownIn(lessonIntroducing(letter).id);
			for (const quoted of cyrillicLettersIn(sound + note)) {
				expect(known, `${letter} card quotes ${quoted}`).toContain(quoted);
			}
		}
	});

	it('translates every word, without Cyrillic', () => {
		for (const word of Object.keys(WORDS) as Word[]) {
			const translation = content.words[word];
			expect(translation.trim(), word).not.toBe('');
			expect(cyrillicLettersIn(translation), word).toEqual([]);
		}
	});
});

describe('English learning content', () => {
	const en = getLearningContent('en');
	const fr = getLearningContent('fr');

	it('[AC-68] has an English counterpart for every section, letter and word of the French content', () => {
		expect(Object.keys(en.sections).sort()).toEqual(Object.keys(fr.sections).sort());
		expect(Object.keys(en.letters).sort()).toEqual(Object.keys(fr.letters).sort());
		expect(Object.keys(en.words).sort()).toEqual(Object.keys(fr.words).sort());
	});

	it('[AC-67] uses the official transliteration as its phonetic one, Ъ marked « ă »', () => {
		for (const letter of BULGARIAN_ALPHABET) {
			const expected = letter === 'Ъ' ? 'ă' : LETTERS[letter].official;
			expect(en.letters[letter].phonetic, letter).toBe(expected);
		}
	});
});
