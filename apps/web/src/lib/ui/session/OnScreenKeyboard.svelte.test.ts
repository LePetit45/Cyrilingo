import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { getMessages } from '#lib/i18n/index.js';
import { asGuest } from '../testing/component.js';
import OnScreenKeyboard from './OnScreenKeyboard.svelte';

const onkey = vi.fn();
const onbackspace = vi.fn();

/** The keys of the keyboard on screen, row after row, backspace left out. */
function keys() {
	return [...document.querySelectorAll('.key')]
		.map((key) => key.textContent?.trim() ?? '')
		.filter((key) => key !== '')
		.join('');
}

afterEach(() => {
	onkey.mockReset();
	onbackspace.mockReset();
});

describe('in-app keyboard', () => {
	it('[AC-67] is AZERTY in French', async () => {
		asGuest();
		await render(OnScreenKeyboard, { onkey, onbackspace });
		await expect.element(page.getByRole('group', { name: 'Clavier' })).toBeVisible();
		expect(keys()).toBe('azertyuiopqsdfghjklmwxcvbn');
	});

	it('[AC-67] is QWERTY in English, and types the key tapped', async () => {
		asGuest(undefined, { language: 'en' });
		await render(OnScreenKeyboard, { onkey, onbackspace });
		await expect.element(page.getByRole('group', { name: 'Keyboard' })).toBeVisible();
		expect(keys()).toBe('qwertyuiopasdfghjklzxcvbnm');
		await page.getByRole('button', { name: 'z', exact: true }).click();
		expect(onkey).toHaveBeenCalledWith('z');
		await page.getByRole('button', { name: getMessages('en').keyboard.backspace }).click();
		expect(onbackspace).toHaveBeenCalled();
	});

	it('takes another layout when one is given', async () => {
		asGuest();
		await render(OnScreenKeyboard, { layout: ['абв'], onkey, onbackspace });
		await expect.element(page.getByRole('button', { name: 'б', exact: true })).toBeVisible();
		expect(keys()).toBe('абв');
	});
});
