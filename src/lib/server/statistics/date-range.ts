import { error } from '@sveltejs/kit';
import type { Game } from '#lib/domain/game.js';

export interface StatisticsDateRange {
	start: Date;
	end: Date;
}

export function readStatisticsDateRange(url: URL): StatisticsDateRange | undefined {
	const startValue = url.searchParams.get('start');
	const endValue = url.searchParams.get('end');
	const fromValue = url.searchParams.get('from');
	const toValue = url.searchParams.get('to');
	for (const value of [fromValue, toValue]) {
		if (value === null) continue;
		const date = new Date(`${value}T00:00:00.000Z`);
		if (
			!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
			!Number.isFinite(date.getTime()) ||
			date.toISOString().slice(0, 10) !== value ||
			value < '1000-01-01' ||
			value > '9998-12-30'
		) {
			throw error(400, 'Ungültiger Zeitraum.');
		}
	}
	if (
		(fromValue === null) !== (toValue === null) ||
		(fromValue !== null && toValue !== null && fromValue > toValue) ||
		(fromValue !== null && (startValue === null || endValue === null)) ||
		(url.searchParams.get('range') === 'custom' && fromValue === null)
	) {
		throw error(400, 'Ungültiger Zeitraum.');
	}
	if (startValue === null && endValue === null) return undefined;

	const isoDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
	if (!startValue || !endValue || !isoDateTime.test(startValue) || !isoDateTime.test(endValue)) {
		throw error(400, 'Ungültiger Zeitraum.');
	}
	const start = new Date(startValue);
	const end = new Date(endValue);
	if (
		!Number.isFinite(start.getTime()) ||
		!Number.isFinite(end.getTime()) ||
		start.toISOString() !== startValue ||
		end.toISOString() !== endValue ||
		start >= end
	) {
		throw error(400, 'Ungültiger Zeitraum.');
	}
	return { start, end };
}

export function gameIsInStatisticsDateRange(
	game: Pick<Game, 'createdAt'>,
	range?: StatisticsDateRange
): boolean {
	return !range || (game.createdAt >= range.start && game.createdAt < range.end);
}
