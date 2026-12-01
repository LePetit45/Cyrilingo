import { describe, expect, it, vi } from 'vitest';
import { createApiClient, REQUEST_TIMEOUT_MS } from './client.js';

/** A fetch answering every call with this status and JSON body, recording its calls. */
function fakeFetch(status: number, body?: unknown) {
	return vi.fn<typeof fetch>(
		async () =>
			new Response(body === undefined ? null : JSON.stringify(body), {
				status,
				headers: { 'Content-Type': 'application/json' }
			})
	);
}

describe('createApiClient', () => {
	it('sends JSON bodies to relative /api paths', async () => {
		const fetch = fakeFetch(201);
		const result = await createApiClient(fetch).signUp('ana@example.com', 'a password');
		expect(result).toEqual({ ok: true, value: undefined });
		expect(fetch).toHaveBeenCalledWith('/api/auth/signup', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'ana@example.com', password: 'a password' }),
			signal: expect.any(AbortSignal)
		});
	});

	it('sends no body and no content type when there is nothing to send', async () => {
		const fetch = fakeFetch(204);
		await createApiClient(fetch).deleteAccount();
		expect(fetch).toHaveBeenCalledWith('/api/me', {
			method: 'DELETE',
			headers: {},
			signal: expect.any(AbortSignal)
		});
	});

	it('regenerates the agent key with POST /api/me/agent-token', async () => {
		const fetch = vi.fn(async () => Response.json({ token: 't', expiresAt: 'later' }));
		expect(await createApiClient(fetch).regenerateAgentToken()).toEqual({
			ok: true,
			value: { token: 't', expiresAt: 'later' }
		});
		expect(fetch).toHaveBeenCalledWith('/api/me/agent-token', {
			method: 'POST',
			headers: {},
			signal: expect.any(AbortSignal)
		});
	});

	it('sends a recording as WAV audio, with the word in the query', async () => {
		const fetchFn = vi.fn(async () => Response.json({ outcome: 'match' }));
		const audio = new Uint8Array([82, 73, 70, 70]);
		const result = await createApiClient(fetchFn).recognizeSpeech('котка', audio);
		expect(result).toEqual({ ok: true, value: { outcome: 'match' } });
		expect(fetchFn).toHaveBeenCalledWith(
			`/api/speech/recognitions?word=${encodeURIComponent('котка')}`,
			expect.objectContaining({
				method: 'POST',
				headers: { 'Content-Type': 'audio/wav' },
				body: audio
			})
		);
	});

	it('knows the read-aloud refusals', async () => {
		const fetchFn = vi.fn(async () =>
			Response.json({ error: { code: 'speech_quota_reached', message: '…' } }, { status: 429 })
		);
		expect(await createApiClient(fetchFn).recognizeSpeech('котка', new Uint8Array())).toEqual({
			ok: false,
			error: 'speech_quota_reached'
		});
	});

	it('encodes list ids and Cyrillic words in paths', async () => {
		const fetch = fakeFetch(200, {});
		await createApiClient(fetch).removeWordFromList('a1b2', 'котка');
		expect(fetch).toHaveBeenCalledWith(
			`/api/word-lists/a1b2/words/${encodeURIComponent('котка')}`,
			expect.objectContaining({ method: 'DELETE' })
		);
	});

	it('returns the parsed body of a success', async () => {
		const account = {
			email: 'ana@example.com',
			hasPassword: true,
			providers: [],
			features: { readAloud: false, google: false }
		};
		const result = await createApiClient(fakeFetch(200, account)).getAccount();
		expect(result).toEqual({ ok: true, value: account });
	});

	it('returns the error code of a refusal, never its message', async () => {
		const result = await createApiClient(
			fakeFetch(401, {
				error: { code: 'invalid_credentials', message: 'Wrong e-mail or password' }
			})
		).signIn('ana@example.com', 'wrong');
		expect(result).toEqual({ ok: false, error: 'invalid_credentials' });
	});

	it('turns an unknown code or a body that is not JSON into `unknown`', async () => {
		const unknownCode = await createApiClient(
			fakeFetch(500, { error: { code: 'internal', message: 'Internal error' } })
		).getAccount();
		expect(unknownCode).toEqual({ ok: false, error: 'unknown' });

		const notJson = await createApiClient(
			vi.fn<typeof fetch>(async () => new Response('<html>Bad gateway</html>', { status: 502 }))
		).getAccount();
		expect(notJson).toEqual({ ok: false, error: 'unknown' });
	});

	it('returns `network` when the request does not reach the API', async () => {
		const offline = vi.fn<typeof fetch>(async () => {
			throw new TypeError('Failed to fetch');
		});
		expect(await createApiClient(offline).signOut()).toEqual({ ok: false, error: 'network' });
	});

	it('maps each call to its route', async () => {
		const fetch = fakeFetch(200, {});
		const client = createApiClient(fetch);
		const progress = { completedLessons: ['l1'], examPassed: false };
		await client.getAccount();
		await client.setPassword({ newPassword: 'a new password' });
		await client.getProgress();
		await client.mergeProgress(progress);
		await client.resetProgress();
		await client.getWordLists();
		await client.createWordList('Animaux');
		await client.renameWordList('a1', 'Bêtes');
		await client.deleteWordList('a1');
		await client.addWordToList('a1', 'котка');
		expect(
			fetch.mock.calls.map(([path, init]) => `${init?.method} ${path} ${init?.body ?? ''}`)
		).toEqual([
			'GET /api/me ',
			'PUT /api/me/password {"newPassword":"a new password"}',
			'GET /api/progress ',
			`PATCH /api/progress ${JSON.stringify(progress)}`,
			'DELETE /api/progress ',
			'GET /api/word-lists ',
			'POST /api/word-lists {"name":"Animaux"}',
			'PATCH /api/word-lists/a1 {"name":"Bêtes"}',
			'DELETE /api/word-lists/a1 ',
			'POST /api/word-lists/a1/words {"word":"котка"}'
		]);
	});

	it('uses the browser fetch by default', async () => {
		const fetch = fakeFetch(204);
		vi.stubGlobal('fetch', fetch);
		try {
			expect(await createApiClient().signOut()).toEqual({ ok: true, value: undefined });
			expect(fetch).toHaveBeenCalledWith('/api/auth/logout', expect.anything());
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('returns `network` when the API does not answer in time', async () => {
		vi.useFakeTimers();
		try {
			// Like a browser fetch: rejects once its signal aborts.
			const hanging = vi.fn<typeof fetch>(
				(_, init) =>
					new Promise((_resolve, reject) =>
						init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
					)
			);
			const result = createApiClient(hanging).getProgress();
			await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
			expect(await result).toEqual({ ok: false, error: 'network' });
		} finally {
			vi.useRealTimers();
		}
	});
});
