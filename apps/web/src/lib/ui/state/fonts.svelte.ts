// Sofia Sans, the font of every Bulgarian text (D2), is loaded before a screen made of Cyrillic
// letters shows (SPEC.md › Four states per screen: the alphabet, lessons, reviews and the exam),
// so the letters never appear in a fallback font with other shapes first.
import { AsyncState } from './async.svelte.js';

/** Loading the Cyrillic subset of Sofia Sans, once per page load. */
export const cyrillicFont = new AsyncState();

/** Starts loading the font, unless it is loading or loaded already. */
export function loadCyrillicFont(): void {
	if (cyrillicFont.status !== 'idle') return;
	void cyrillicFont.run(async () => {
		try {
			// The Cyrillic subset is a file of its own: asking for Cyrillic text loads that one.
			await document.fonts.load('1em "Sofia Sans Variable"', 'Бб');
		} catch {
			// A font that cannot load is no reason to hide the screen: the fallback font shows.
		}
		return { ok: true, value: undefined };
	});
}

/** Whether the screen can show: the font is loaded, or could not be. */
export const cyrillicFontReady = () =>
	cyrillicFont.status === 'success' || cyrillicFont.status === 'error';
