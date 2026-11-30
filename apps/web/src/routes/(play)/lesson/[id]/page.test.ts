import { isHttpError } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { LESSONS } from '@cyrilingo/core/content/course.js';
import { entries, load } from './+page.js';

type LoadEvent = Parameters<typeof load>[0];
const loadLesson = (id: string) => load({ params: { id } } as LoadEvent);

describe('lesson page', () => {
	it('is prerendered once per lesson', async () => {
		expect(await entries()).toEqual(LESSONS.map(({ id }) => ({ id })));
	});

	it('loads a lesson with its number on the path', () => {
		expect(loadLesson('l3')).toEqual({ lesson: LESSONS[2], number: 3 });
	});

	it('answers 404 for an unknown lesson', () => {
		try {
			loadLesson('l99');
			expect.unreachable();
		} catch (error) {
			expect(isHttpError(error, 404)).toBe(true);
		}
	});
});
