import { describe, expect, it } from 'vitest';
import { formatDate, localDate, statisticsDateRangeUrl } from './statistics-date-range';
import {
	gameIsInStatisticsDateRange,
	readStatisticsDateRange
} from '#lib/server/statistics/date-range.js';

describe('statistics date ranges', () => {
	const base = 'http://localhost/statistics?other=kept';
	const today = new Date(2027, 2, 31, 15);

	it.each([
		['this-year', '2027-01-01', '2027-03-31'],
		['last-year', '2026-01-01', '2026-12-31'],
		['last-6-months', '2026-09-30', '2027-03-31'],
		['last-3-months', '2026-12-31', '2027-03-31'],
		['custom', '2026-02-01', '2026-02-28']
	])('%s produces the expected inclusive calendar dates', (preset, from, to) => {
		const url = statisticsDateRangeUrl(base, preset, from, to, today);
		expect(url.searchParams.get('from')).toBe(from);
		expect(url.searchParams.get('to')).toBe(to);
		const range = readStatisticsDateRange(url)!;
		const [y, m, d] = from.split('-').map(Number);
		const [ey, em, ed] = to.split('-').map(Number);
		expect(range.start).toEqual(new Date(y, m - 1, d));
		expect(range.end).toEqual(new Date(ey, em - 1, ed + 1));
		expect(gameIsInStatisticsDateRange({ createdAt: range.start }, range)).toBe(true);
		expect(
			gameIsInStatisticsDateRange({ createdAt: new Date(range.end.getTime() - 1) }, range)
		).toBe(true);
		expect(
			gameIsInStatisticsDateRange({ createdAt: new Date(range.start.getTime() - 1) }, range)
		).toBe(false);
		expect(gameIsInStatisticsDateRange({ createdAt: range.end }, range)).toBe(false);
	});

	it('clears the range for all time and preserves unrelated parameters', () => {
		const selected = statisticsDateRangeUrl(base, 'this-year', '', '', today);
		const all = statisticsDateRangeUrl(selected.href, 'all', '', '', today);
		expect(all.searchParams.toString()).toBe('other=kept');
		expect(readStatisticsDateRange(all)).toBeUndefined();
		expect(gameIsInStatisticsDateRange({ createdAt: new Date(2000, 0, 1) })).toBe(true);
	});

	it('clamps month presets to the last day of the target month', () => {
		const url = statisticsDateRangeUrl(base, 'last-6-months', '', '', new Date(2024, 7, 31));
		expect(url.searchParams.get('from')).toBe('2024-02-29');
	});

	it('includes the entire local day across a daylight-saving transition', () => {
		const url = statisticsDateRangeUrl(base, 'custom', '2026-03-08', '2026-03-08');
		const range = readStatisticsDateRange(url)!;
		expect(range.start).toEqual(new Date(2026, 2, 8));
		expect(range.end).toEqual(new Date(2026, 2, 9));
		expect(gameIsInStatisticsDateRange({ createdAt: new Date(2026, 2, 8, 23, 59) }, range)).toBe(
			true
		);
	});

	it('round-trips date picker values as local calendar dates', () => {
		const selected = new Date(2026, 2, 8, 23, 30);
		expect(formatDate(selected)).toBe('2026-03-08');
		expect(localDate(formatDate(selected))).toEqual(new Date(2026, 2, 8));
	});

	it.each([
		'?start=invalid',
		'?start=2026-02-30T00:00:00.000Z&end=2026-03-02T00:00:00.000Z',
		'?start=2026-03-02T00:00:00.000Z&end=2026-03-01T00:00:00.000Z',
		'?from=invalid&to=2026-03-01',
		'?from=2026-02-30&to=2026-03-01',
		'?from=2026-03-02&to=2026-03-01',
		'?from=0099-01-01&to=2026-03-01',
		'?from=2026-03-01&to=2026-03-02',
		'?range=custom'
	])('rejects invalid bounds: %s', (query) => {
		expect(() => readStatisticsDateRange(new URL(query, base))).toThrow();
	});
});
