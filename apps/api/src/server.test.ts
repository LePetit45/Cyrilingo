import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from './config.js';
import { startServer } from './server.js';

// The HTTP server, without opening a port: it says it listens on the configured one.
const { close, serve } = vi.hoisted(() => {
	const close = vi.fn();
	const serve = vi.fn((options: { port: number }, listening: (info: { port: number }) => void) => {
		listening({ port: options.port });
		return { close };
	});
	return { close, serve };
});
vi.mock('@hono/node-server', () => ({ serve }));

const env = {
	PUBLIC_URL: 'http://localhost:5173',
	// Never reached: the pool connects on the first query only.
	DATABASE_URL: 'postgres://nobody@localhost:1/none',
	API_PORT: '3999'
};

/** Starts the server, catching what it logs and the signal handlers it installs. */
function start(settings: Record<string, string>) {
	const logs: string[] = [];
	vi.spyOn(console, 'log').mockImplementation((line: string) => void logs.push(line));
	vi.spyOn(console, 'warn').mockImplementation((line: string) => void logs.push(line));
	const handlers = new Map<string, () => void>();
	vi.spyOn(process, 'on').mockImplementation(((signal: string, handler: () => void) => {
		handlers.set(signal, handler);
		return process;
	}) as typeof process.on);
	startServer(loadConfig(settings));
	return { logs, handlers };
}

afterEach(() => vi.restoreAllMocks());

describe('startServer', () => {
	it('listens on the configured port and says which features are off', () => {
		const { logs } = start(env);
		expect(serve).toHaveBeenCalledWith(
			expect.objectContaining({ port: 3999, fetch: expect.any(Function) }),
			expect.any(Function)
		);
		expect(logs).toEqual([
			'API listening on port 3999',
			'Google sign-in is off (GOOGLE_CLIENT_ID or SECRET missing)',
			'Read aloud is off (AZURE_SPEECH_KEY or REGION missing)'
		]);
	});

	it('says nothing more when every feature is on', () => {
		const google = { GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' };
		const { logs } = start({
			...env,
			...google,
			AZURE_SPEECH_KEY: 'key',
			AZURE_SPEECH_REGION: 'westeurope'
		});
		expect(logs).toEqual(['API listening on port 3999']);
	});

	it('reports the settings it ignored', () => {
		const { logs } = start({ ...env, AZURE_SPEECH_KEY: 'key', AZURE_SPEECH_REGION: 'West Europe' });
		expect(logs).toContain(
			'AZURE_SPEECH_REGION is not a region name (such as westeurope): read aloud is off'
		);
		expect(logs).toContain('Read aloud is off (AZURE_SPEECH_KEY or REGION missing)');
	});

	it('closes the server and the database on SIGINT and SIGTERM', () => {
		const { handlers } = start(env);
		expect([...handlers.keys()]).toEqual(['SIGINT', 'SIGTERM']);
		handlers.get('SIGTERM')!();
		expect(close).toHaveBeenCalled();
	});
});
