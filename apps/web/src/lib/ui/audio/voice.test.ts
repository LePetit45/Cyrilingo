import { afterEach, describe, expect, it, vi } from 'vitest';
import { BULGARIAN_ALPHABET } from '@cyrilingo/core/alphabet.js';
import { SYLLABLES, WORDS } from '@cyrilingo/core/content/corpus.js';
import { playVoice, voiceUrl } from './voice.js';

// Recordings are generated from the course content (spec §10.1): after editing the corpus, run
// `npm run audio` so every new reading gets its files.
describe('recordings', () => {
	it('exist for every letter', () => {
		const missing = BULGARIAN_ALPHABET.filter((letter) => !voiceUrl(letter));
		expect(missing).toEqual([]);
	});

	it('exist at normal and slow speed for every word and syllable', () => {
		const missing = [...Object.keys(WORDS), ...SYLLABLES].filter(
			(reading) => !voiceUrl(reading) || !voiceUrl(reading, true)
		);
		expect(missing).toEqual([]);
	});
});

describe('playVoice', () => {
	/** An audio element recording what it plays; `play` fails as when autoplay is blocked. */
	class FakeAudio {
		static played: FakeAudio[] = [];
		static blocked = false;
		paused = false;
		constructor(readonly src: string) {}
		play() {
			FakeAudio.played.push(this);
			return FakeAudio.blocked ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve();
		}
		pause() {
			this.paused = true;
		}
	}

	afterEach(() => {
		vi.unstubAllGlobals();
		FakeAudio.played = [];
		FakeAudio.blocked = false;
	});

	it('plays a recording at normal or slow speed, stopping the previous one', () => {
		vi.stubGlobal('Audio', FakeAudio);
		playVoice('котка');
		playVoice('котка', true);
		const [first, second] = FakeAudio.played;
		expect(first.src).toBe(voiceUrl('котка'));
		expect(second.src).toBe(voiceUrl('котка', true));
		expect(first.paused).toBe(true);
		expect(second.paused).toBe(false);
	});

	it('does nothing for a name without a recording, nor when autoplay is blocked', async () => {
		vi.stubGlobal('Audio', FakeAudio);
		playVoice('not a reading');
		expect(FakeAudio.played).toEqual([]);
		FakeAudio.blocked = true;
		playVoice('А');
		await Promise.resolve();
		expect(FakeAudio.played).toHaveLength(1);
	});
});
