import type { ServerLoad } from '@sveltejs/kit';
import { requireUserOrRedirectToLogin } from '#lib/server/auth/guard.js';
import { getGroupStatistics } from '#lib/server/statistics/group.js';
import { GameRepository } from '#lib/server/repositories/game.js';
import {
	gameIsInStatisticsDateRange,
	readStatisticsDateRange
} from '#lib/server/statistics/date-range.js';

export const load: ServerLoad = async ({ params, locals, url }) => {
	const user = requireUserOrRedirectToLogin({ locals, url });
	const groupId = params.group!;
	const dateRange = readStatisticsDateRange(url);

	// Get finished games count immediately for frontend to decide if showing spinners or alert
	const gameRepo = new GameRepository(user.id);
	const listRes = await gameRepo.listByGroup(groupId);
	const gamesList = listRes.ok ? listRes.value || [] : [];

	const finishedGamesCount = listRes.ok
		? (gamesList || []).filter(
				(g: any) =>
					g &&
					typeof g.isFinished === 'function' &&
					g.isFinished() &&
					gameIsInStatisticsDateRange(g, dateRange)
			).length
		: 0;

	const statsPromise = getGroupStatistics({ principalId: user.id, groupId, dateRange });
	return { statsPromise, finishedGamesCount };
};
