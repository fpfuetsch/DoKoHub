import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), getStatistics: vi.fn() }));
vi.mock('#lib/server/auth/guard.js', () => ({ requireUserOrRedirectToLogin: mocks.requireUser }));
vi.mock('#lib/server/statistics/player.js', () => ({ getPlayerStatistics: mocks.getStatistics }));

import { load } from './+page.server';

describe('player statistics page load', () => {
	it('passes the selected date range to player statistics', async () => {
		mocks.requireUser.mockReturnValue({ id: 'player' });
		mocks.getStatistics.mockResolvedValue({});
		await load({
			locals: {},
			url: new URL(
				'http://localhost/statistics?start=2026-01-01T00:00:00.000Z&end=2026-02-01T00:00:00.000Z'
			)
		} as Parameters<typeof load>[0]);
		expect(mocks.getStatistics).toHaveBeenCalledWith({
			principalId: 'player',
			dateRange: { start: new Date('2026-01-01Z'), end: new Date('2026-02-01Z') }
		});
	});
});
