import type { BulgarianLetter } from '../alphabet.js';
import { LOCALES, type Locale } from '../locale.js';
import type { LetterData } from './types.js';

/** A letter's data, its accepted spellings being the union of every language's (French first). */
function letter(
	official: string,
	spellings: Readonly<Record<Locale, readonly string[]>>,
	rest: Pick<LetterData, 'taughtAs' | 'distinctBulgarianLowercase'>
): LetterData {
	const accepted = [...new Set(LOCALES.flatMap((locale) => spellings[locale]))];
	return { official, spellings, accepted, ...rest };
}

/**
 * Data for the 30 letters (spec §3.4, §5.3). This is the reviewed table of accepted Latin
 * variants, by language: French learners write Ж « j » or, as on signs, « zh »; English ones
 * « zh ». Each Cyrillic letter is checked on its own against the union of the lists, so
 * transliterations can be mixed within one word, whatever the interface language.
 *
 * `distinctBulgarianLowercase` matches the letters Sofia Sans draws differently under its Russian
 * `locl` substitutions: Bulgarian shapes are the font's defaults.
 */
export const LETTERS: Readonly<Record<BulgarianLetter, LetterData>> = {
	А: letter('a', { fr: ['a'], en: ['a'] }, { distinctBulgarianLowercase: false }),
	Б: letter('b', { fr: ['b'], en: ['b'] }, { distinctBulgarianLowercase: false }),
	В: letter('v', { fr: ['v'], en: ['v'] }, { distinctBulgarianLowercase: true }),
	Г: letter('g', { fr: ['g'], en: ['g'] }, { distinctBulgarianLowercase: true }),
	Д: letter('d', { fr: ['d'], en: ['d'] }, { distinctBulgarianLowercase: true }),
	Е: letter('e', { fr: ['e'], en: ['e'] }, { distinctBulgarianLowercase: false }),
	Ж: letter('zh', { fr: ['j', 'zh'], en: ['zh'] }, { distinctBulgarianLowercase: true }),
	З: letter('z', { fr: ['z'], en: ['z'] }, { distinctBulgarianLowercase: true }),
	И: letter('i', { fr: ['i'], en: ['i'] }, { distinctBulgarianLowercase: true }),
	Й: letter('y', { fr: ['y', 'i'], en: ['y', 'i'] }, { distinctBulgarianLowercase: true }),
	К: letter('k', { fr: ['k'], en: ['k'] }, { distinctBulgarianLowercase: true }),
	Л: letter('l', { fr: ['l'], en: ['l'] }, { distinctBulgarianLowercase: true }),
	М: letter('m', { fr: ['m'], en: ['m'] }, { distinctBulgarianLowercase: false }),
	Н: letter('n', { fr: ['n'], en: ['n'] }, { distinctBulgarianLowercase: false }),
	О: letter('o', { fr: ['o'], en: ['o'] }, { distinctBulgarianLowercase: false }),
	П: letter('p', { fr: ['p'], en: ['p'] }, { distinctBulgarianLowercase: true }),
	Р: letter('r', { fr: ['r'], en: ['r'] }, { distinctBulgarianLowercase: false }),
	С: letter('s', { fr: ['s'], en: ['s'] }, { distinctBulgarianLowercase: false }),
	Т: letter('t', { fr: ['t'], en: ['t'] }, { distinctBulgarianLowercase: true }),
	У: letter('u', { fr: ['ou', 'u'], en: ['u'] }, { distinctBulgarianLowercase: false }),
	Ф: letter('f', { fr: ['f'], en: ['f'] }, { distinctBulgarianLowercase: false }),
	Х: letter('h', { fr: ['h', 'kh'], en: ['h', 'kh'] }, { distinctBulgarianLowercase: false }),
	Ц: letter('ts', { fr: ['ts', 'tz'], en: ['ts', 'tz'] }, { distinctBulgarianLowercase: true }),
	Ч: letter('ch', { fr: ['tch', 'ch'], en: ['ch'] }, { distinctBulgarianLowercase: false }),
	Ш: letter('sh', { fr: ['ch', 'sh'], en: ['sh'] }, { distinctBulgarianLowercase: true }),
	Щ: letter('sht', { fr: ['cht', 'sht'], en: ['sht'] }, { distinctBulgarianLowercase: true }),
	Ъ: letter('a', { fr: ['a', 'eu', 'u'], en: ['a', 'u'] }, { distinctBulgarianLowercase: true }),
	Ь: letter(
		'yo',
		{ fr: ['y', 'i'], en: ['y'] },
		{ taughtAs: 'ьо', distinctBulgarianLowercase: true }
	),
	Ю: letter(
		'yu',
		{ fr: ['iou', 'yu', 'ju'], en: ['yu', 'ju'] },
		{ distinctBulgarianLowercase: true }
	),
	Я: letter(
		'ya',
		{ fr: ['ia', 'ya', 'ja'], en: ['ya', 'ja'] },
		{ distinctBulgarianLowercase: false }
	)
};
