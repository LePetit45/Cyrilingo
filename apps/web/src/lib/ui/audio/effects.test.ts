import { afterEach, describe, expect, it, vi } from 'vitest';

/** A Web Audio context recording the notes it plays. */
class FakeAudioContext {
	static instances: FakeAudioContext[] = [];
	state = 'suspended';
	currentTime = 10;
	destination = {};
	resume = vi.fn(async () => void (this.state = 'running'));
	notes: { type: string; frequency: number; start: number; stop: number }[] = [];

	constructor() {
		FakeAudioContext.instances.push(this);
	}

	createOscillator() {
		const note = { type: '', frequency: 0, start: 0, stop: 0 };
		this.notes.push(note);
		return {
			set type(type: string) {
				note.type = type;
			},
			frequency: {
				set value(value: number) {
					note.frequency = value;
				}
			},
			connect: (gain: unknown) => gain,
			start: (at: number) => void (note.start = at),
			stop: (at: number) => void (note.stop = at)
		};
	}

	createGain() {
		const param = {
			setValueAtTime: vi.fn(),
			linearRampToValueAtTime: vi.fn(),
			exponentialRampToValueAtTime: vi.fn()
		};
		return { gain: param, connect: (destination: unknown) => destination };
	}
}

/** A fresh copy of the module, which keeps one audio context. */
async function load() {
	vi.resetModules();
	return import('./effects.js');
}

afterEach(() => {
	vi.unstubAllGlobals();
	FakeAudioContext.instances = [];
});

describe('playEffect', () => {
	it('plays the notes of each effect on one audio context, resumed if suspended', async () => {
		vi.stubGlobal('AudioContext', FakeAudioContext);
		const { playEffect } = await load();
		playEffect('correct');
		playEffect('wrong');
		playEffect('complete');
		expect(FakeAudioContext.instances).toHaveLength(1);
		const [context] = FakeAudioContext.instances;
		expect(context.resume).toHaveBeenCalledOnce();
		expect(context.notes.map(({ type, frequency }) => `${type} ${frequency}`)).toEqual([
			'sine 880',
			'sine 1318.5',
			'triangle 220',
			'triangle 174.6',
			'sine 523.3',
			'sine 659.3',
			'sine 784',
			'sine 1046.5'
		]);
		expect(context.notes[1]).toMatchObject({ start: 10.09, stop: 10.31 });
	});

	it('stays silent without Web Audio', async () => {
		vi.stubGlobal('AudioContext', undefined);
		const { playEffect } = await load();
		expect(() => playEffect('correct')).not.toThrow();
	});

	it('never lets a failing audio context break the lesson', async () => {
		vi.stubGlobal(
			'AudioContext',
			class {
				constructor() {
					throw new Error('Too many audio contexts');
				}
			}
		);
		const { playEffect } = await load();
		expect(() => playEffect('wrong')).not.toThrow();
	});
});

describe('vibrateWrong', () => {
	it('vibrates briefly where supported', async () => {
		const vibrate = vi.fn();
		vi.stubGlobal('navigator', { vibrate });
		const { vibrateWrong } = await load();
		vibrateWrong();
		expect(vibrate).toHaveBeenCalledWith(120);
	});

	it('does nothing where vibration is missing or refused', async () => {
		const { vibrateWrong } = await load();
		vi.stubGlobal('navigator', {});
		expect(() => vibrateWrong()).not.toThrow();
		vi.stubGlobal('navigator', {
			vibrate: () => {
				throw new Error('Not allowed');
			}
		});
		expect(() => vibrateWrong()).not.toThrow();
	});
});
