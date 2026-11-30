import { beforeEach, describe, expect, it, vi } from 'vitest';

// The global scope of the worker, and the caches the old worker filled.
const { scope, cacheNames, clients } = vi.hoisted(() => {
	const listeners = new Map<string, (event: unknown) => void>();
	const clients = [
		{ url: 'https://example.test/', navigate: vi.fn(async () => {}) },
		{ url: 'https://example.test/alphabet', navigate: vi.fn(async () => Promise.reject()) }
	];
	const scope = {
		listeners,
		addEventListener: (type: string, listener: (event: unknown) => void) =>
			void listeners.set(type, listener),
		skipWaiting: vi.fn(async () => {}),
		registration: { unregister: vi.fn(async () => true) },
		clients: { matchAll: vi.fn(async () => clients) }
	};
	return { scope, cacheNames: ['cyrilingo-v1', 'cyrilingo-v2', 'other-app'], clients };
});

vi.mock('$app/service-worker', () => ({ self: scope }));

const caches = {
	keys: vi.fn(async () => [...cacheNames]),
	delete: vi.fn(async () => true)
};

/** Sends a lifecycle event to the worker; resolves once what it waits for is done. */
async function dispatch(type: string) {
	let done: Promise<unknown> = Promise.resolve();
	scope.listeners.get(type)!({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
	await done;
}

beforeEach(async () => {
	vi.stubGlobal('caches', caches);
	await import('./index.js');
});

describe('service worker', () => {
	it('takes over at once when installed', async () => {
		await dispatch('install');
		expect(scope.skipWaiting).toHaveBeenCalled();
	});

	it('deletes the old caches, unregisters itself and reloads its pages', async () => {
		await dispatch('activate');
		expect(caches.delete.mock.calls).toEqual([['cyrilingo-v1'], ['cyrilingo-v2']]);
		expect(scope.registration.unregister).toHaveBeenCalled();
		expect(scope.clients.matchAll).toHaveBeenCalledWith({ type: 'window' });
		for (const client of clients) expect(client.navigate).toHaveBeenCalledWith(client.url);
	});
});
