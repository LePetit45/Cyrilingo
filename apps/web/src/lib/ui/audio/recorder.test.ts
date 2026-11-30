import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	MAX_RECORDING_MS,
	MicrophoneError,
	startRecording,
	STOP_TAIL_MS,
	WARM_UP_MS
} from './recorder.js';

/** A MediaRecorder that hands over one chunk when stopped, or fails on demand. */
class FakeMediaRecorder extends EventTarget {
	static last: FakeMediaRecorder;
	state: 'inactive' | 'recording' = 'inactive';
	mimeType = 'audio/webm';

	constructor(readonly stream: unknown) {
		super();
		FakeMediaRecorder.last = this;
	}

	start() {
		this.state = 'recording';
		queueMicrotask(() => this.dispatchEvent(new Event('start')));
	}

	stop() {
		this.state = 'inactive';
		for (const data of [new Blob([]), new Blob([new Uint8Array([1, 2, 3])])]) {
			this.dispatchEvent(Object.assign(new Event('dataavailable'), { data }));
		}
		this.dispatchEvent(new Event('stop'));
	}

	fail() {
		this.dispatchEvent(new Event('error'));
	}
}

/** Decodes any recording as a short 16 kHz mono sound. */
class FakeOfflineAudioContext {
	async decodeAudioData() {
		return {
			numberOfChannels: 1,
			sampleRate: 16_000,
			getChannelData: () => new Float32Array([0, 0.25, -0.25, 0])
		};
	}
}

const track = { stop: vi.fn() };
const getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }));

/** Starts a recording, letting the microphone warm up. */
async function start() {
	const recording = startRecording();
	await vi.advanceTimersByTimeAsync(WARM_UP_MS);
	return recording;
}

beforeEach(() => {
	vi.useFakeTimers();
	vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
	vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
	vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

describe('startRecording', () => {
	it('records until stopped, a little after the tap, then gives a WAV file', async () => {
		const recording = await start();
		expect(getUserMedia).toHaveBeenCalledWith({
			audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false }
		});
		recording.stop();
		recording.stop();
		await vi.advanceTimersByTimeAsync(STOP_TAIL_MS - 1);
		expect(FakeMediaRecorder.last.state).toBe('recording');
		await vi.advanceTimersByTimeAsync(1);
		const wav = await recording.finished;
		expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF');
		expect(track.stop).toHaveBeenCalled();
	});

	it('stops by itself after the longest recording', async () => {
		const recording = await start();
		await vi.advanceTimersByTimeAsync(MAX_RECORDING_MS);
		expect(FakeMediaRecorder.last.state).toBe('inactive');
		await expect(recording.finished).resolves.toBeInstanceOf(Uint8Array);
	});

	it('throws a cancelled recording away', async () => {
		const recording = await start();
		recording.cancel();
		await expect(recording.finished).rejects.toThrow('Recording cancelled');
		expect(track.stop).toHaveBeenCalled();
	});

	it('fails when the recorder fails', async () => {
		const recording = await start();
		FakeMediaRecorder.last.fail();
		await expect(recording.finished).rejects.toBeInstanceOf(MicrophoneError);
	});

	it('tells a refused microphone from a missing one', async () => {
		for (const [name, reason] of [
			['NotAllowedError', 'denied'],
			['SecurityError', 'denied'],
			['NotFoundError', 'missing']
		]) {
			getUserMedia.mockRejectedValueOnce(Object.assign(new Error(name), { name }));
			await expect(startRecording()).rejects.toMatchObject({ reason });
		}
		getUserMedia.mockRejectedValueOnce(null);
		await expect(startRecording()).rejects.toMatchObject({ reason: 'missing' });
	});

	it('fails as missing without a microphone API', async () => {
		vi.stubGlobal('navigator', {});
		await expect(startRecording()).rejects.toMatchObject({ reason: 'missing' });
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('MediaRecorder', undefined);
		await expect(startRecording()).rejects.toMatchObject({ reason: 'missing' });
	});
});
