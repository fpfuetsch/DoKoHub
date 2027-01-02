import type { ServerLoad } from '@sveltejs/kit';
import { requireUserOrRedirectToLogin } from '#lib/server/auth/guard.js';
import { getPlayerStatistics } from '#lib/server/statistics/player.js';
import { readStatisticsDateRange } from '#lib/server/statistics/date-range.js';

export const load: ServerLoad = async ({ locals, url }) => {
	const user = requireUserOrRedirectToLogin({ locals, url });

	const dateRange = readStatisticsDateRange(url);
	const statsPromise = getPlayerStatistics({ principalId: user.id, dateRange });
	return { statsPromise };
};
