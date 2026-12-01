// Reactive app state: progress and settings, loaded from and saved to localStorage (spec §6).
// The logic lives in @cyrilingo/core (progress.ts); this module only makes it reactive for the UI.
import { preferredLocale, type Locale } from '@cyrilingo/core/locale.js';
import {
	completeLesson,
	loadProgress,
	loadSettings,
	passExam,
	resetProgress,
	saveProgress,
	saveSettings,
	type KeyValueStore,
	type Progress,
	type Settings
} from '@cyrilingo/core/progress.js';
import { setLocaleSource } from '#lib/i18n/index.js';

/** localStorage, or a throwaway in-memory store where it does not exist (prerendering). */
export function browserStore(): KeyValueStore {
	if (typeof localStorage !== 'undefined') return localStorage;
	// Not reactive on purpose: AppState holds the reactive copies.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

class AppState {
	#store = browserStore();
	progress = $state<Progress>(loadProgress(this.#store));
	settings = $state<Settings>(loadSettings(this.#store));

	/**
	 * The interface language (SPEC.md › UI › Languages): the one chosen in the settings, else the
	 * browser's when supported, else French.
	 */
	get locale(): Locale {
		const browser =
			typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language]);
		return this.settings.language ?? preferredLocale(browser);
	}

	completeLesson(lessonId: string) {
		this.progress = completeLesson(this.progress, lessonId);
		saveProgress(this.#store, this.progress);
	}

	passExam() {
		this.progress = passExam(this.progress);
		saveProgress(this.#store, this.progress);
	}

	resetProgress() {
		this.progress = resetProgress(this.#store);
	}

	/** Takes the account's progress as the device's copy (SPEC.md › Guests and progress sync). */
	replaceProgress(progress: Progress) {
		this.progress = progress;
		saveProgress(this.#store, progress);
	}

	updateSettings(changes: Partial<Settings>) {
		this.settings = { ...this.settings, ...changes };
		saveSettings(this.#store, this.settings);
	}
}

export const app = new AppState();

// The UI text follows the device setting, at once: templates reading it update by themselves.
setLocaleSource(() => app.locale);
