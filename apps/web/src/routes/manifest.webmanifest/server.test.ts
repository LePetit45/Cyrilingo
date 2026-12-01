import { describe, expect, it } from 'vitest';
import { webManifest } from '#lib/pwa/manifest.js';
import { GET, prerender } from './+server.js';

describe('manifest.webmanifest', () => {
	it('is written at build time as the web app manifest', async () => {
		expect(prerender).toBe(true);
		const response = GET();
		expect(response.headers.get('content-type')).toBe('application/manifest+json');
		expect(await response.json()).toEqual(webManifest);
	});
});
