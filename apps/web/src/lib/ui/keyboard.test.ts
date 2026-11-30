import { afterEach, describe, expect, it, vi } from 'vitest';
import { isShortcutBlocked } from './keyboard.js';

/** A page whose quit confirmation is open or not. */
function page(dialogOpen: boolean) {
	vi.stubGlobal('document', {
		querySelector: (selector: string) => (selector === 'dialog[open]' && dialogOpen ? {} : null)
	});
}

const key = (init: Partial<KeyboardEvent> = {}) =>
	({
		defaultPrevented: false,
		repeat: false,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		...init
	}) as KeyboardEvent;

afterEach(() => vi.unstubAllGlobals());

describe('isShortcutBlocked', () => {
	it('lets a plain key through', () => {
		page(false);
		expect(isShortcutBlocked(key())).toBe(false);
	});

	it('blocks modified, repeated and already handled keys', () => {
		page(false);
		for (const init of [
			{ ctrlKey: true },
			{ metaKey: true },
			{ altKey: true },
			{ repeat: true },
			{ defaultPrevented: true }
		]) {
			expect(isShortcutBlocked(key(init)), JSON.stringify(init)).toBe(true);
		}
	});

	it('blocks every key while a modal dialog is open', () => {
		page(true);
		expect(isShortcutBlocked(key())).toBe(true);
	});
});
