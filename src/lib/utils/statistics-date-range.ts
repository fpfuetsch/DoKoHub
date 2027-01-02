export function formatDate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

function subtractMonths(date: Date, months: number): Date {
	const result = new Date(date.getFullYear(), date.getMonth() - months, 1);
	const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
	result.setDate(Math.min(date.getDate(), lastDay));
	return result;
}

export function localDate(value: string): Date {
	const [year, month, day] = value.split('-').map(Number);
	return new Date(year, month - 1, day);
}

export function statisticsDateRangeUrl(
	currentUrl: string,
	range: string,
	from: string,
	to: string,
	today = new Date()
): URL {
	const url = new URL(currentUrl);
	for (const key of ['range', 'from', 'to', 'start', 'end']) url.searchParams.delete(key);
	if (range === 'all') return url;

	let first: Date;
	let last: Date;
	if (range === 'custom') {
		first = localDate(from);
		last = localDate(to);
	} else if (range === 'last-year') {
		first = new Date(today.getFullYear() - 1, 0, 1);
		last = new Date(today.getFullYear() - 1, 11, 31);
	} else if (range === 'this-year') {
		first = new Date(today.getFullYear(), 0, 1);
		last = today;
	} else if (range === 'last-6-months' || range === 'last-3-months') {
		first = subtractMonths(today, range === 'last-6-months' ? 6 : 3);
		last = today;
	} else {
		throw new Error('Ungültiger Zeitraum.');
	}

	url.searchParams.set('range', range);
	url.searchParams.set('from', formatDate(first));
	url.searchParams.set('to', formatDate(last));
	url.searchParams.set('start', localDate(formatDate(first)).toISOString());
	const end = localDate(formatDate(last));
	end.setDate(end.getDate() + 1);
	url.searchParams.set('end', end.toISOString());
	return url;
}
