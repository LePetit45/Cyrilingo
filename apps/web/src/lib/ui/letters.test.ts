import { describe, expect, it } from 'vitest';
import {
	letterGlyph,
	officialOf,
	officialTransliteration,
	phoneticOf,
	phoneticReading,
	soundChoiceText,
	translationOf
} from './letters.js';

describe('letter display', () => {
	it('shows both cases of a letter, or the combination it is taught as', () => {
		expect(letterGlyph('Д')).toBe('Дд');
		expect(letterGlyph('Ь')).toBe('ьо');
	});

	it('gives the phonetic and the official transliterations of a letter', () => {
		expect(phoneticOf('Ж')).toBe('j');
		expect(officialOf('Ж')).toBe('zh');
		expect(phoneticOf('Щ')).toBe('cht');
		expect(officialOf('Щ')).toBe('sht');
	});

	it('shows a sound choice as the letter sound or the Latin trap', () => {
		expect(soundChoiceText({ letter: 'Ж' })).toBe('j');
		expect(soundChoiceText({ latin: 'b' })).toBe('b');
	});

	it('spells a reading with the phonetic and the official transliterations', () => {
		expect(phoneticReading('жаба')).toBe('jaba');
		expect(officialTransliteration('жаба')).toBe('zhaba');
	});

	it('translates corpus words, not syllables', () => {
		expect(translationOf('котка')).toBe('chat');
		expect(translationOf('ма')).toBeUndefined();
	});
});
