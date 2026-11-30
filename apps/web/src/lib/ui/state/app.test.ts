import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryStore } from './testing.js';

let storage: ReturnType<typeof memoryStore>;

/** A fresh copy of the module, reading the localStorage of the test. */
async function load() {
	vi.resetModules();
	return import('./app.svelte.js');
}

beforeEach(() => {
	storage = memoryStore();
	vi.stubGlobal('localStorage', storage);
});

afterEach(() => vi.unstubAllGlobals());

describe('browserStore', () => {
	it('is localStorage in a browser', async () => {
		const { browserStore } = await load();
		expect(browserStore()).toBe(storage);
	});

	it('keeps values in memory where there is no localStorage', async () => {
		vi.stubGlobal('localStorage', undefined);
		const { browserStore } = await load();
		const store = browserStore();
		expect(store.getItem('key')).toBeNull();
		store.setItem('key', 'value');
		expect(store.getItem('key')).toBe('value');
		store.removeItem('key');
		expect(store.getItem('key')).toBeNull();
	});
});

describe('app state', () => {
	const savedProgress = () => JSON.parse(storage.data.get('cyrilingo.progress.v1') ?? 'null');

	it('starts from the saved progress and settings', async () => {
		storage.setItem(
			'cyrilingo.progress.v1',
			JSON.stringify({ completedLessons: ['l1'], examPassed: false })
		);
		storage.setItem(
			'cyrilingo.settings.v1',
			JSON.stringify({ sound: false, soundEffects: true, welcomed: true })
		);
		const { app } = await load();
		expect(app.progress).toEqual({ completedLessons: ['l1'], examPassed: false });
		expect(app.settings).toEqual({ sound: false, soundEffects: true, welcomed: true });
	});

	it('saves each change of progress', async () => {
		const { app } = await load();
		app.completeLesson('l2');
		expect(savedProgress()).toEqual({ completedLessons: ['l2'], examPassed: false });
		app.passExam();
		expect(savedProgress()).toEqual({ completedLessons: ['l2'], examPassed: true });
		app.replaceProgress({ completedLessons: ['l1', 'l3'], examPassed: false });
		expect(app.progress).toEqual({ completedLessons: ['l1', 'l3'], examPassed: false });
		expect(savedProgress()).toEqual(app.progress);
		app.resetProgress();
		expect(app.progress).toEqual({ completedLessons: [], examPassed: false });
		expect(storage.data.has('cyrilingo.progress.v1')).toBe(false);
	});

	it('saves a change of settings, keeping the others', async () => {
		const { app } = await load();
		app.updateSettings({ soundEffects: false });
		expect(app.settings).toEqual({ sound: true, soundEffects: false, welcomed: false });
		expect(JSON.parse(storage.data.get('cyrilingo.settings.v1')!)).toEqual(app.settings);
	});
});
