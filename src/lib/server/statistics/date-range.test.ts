import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoundType, Team } from '#lib/domain/enums.js';
import { getGroupStatistics } from './group';
import { getPlayerStatistics } from './player';

const mocks = vi.hoisted(() => ({
	listByGroup: vi.fn(),
	getById: vi.fn(),
	listGroups: vi.fn(),
	getPlayer: vi.fn()
}));

vi.mock('#lib/server/repositories/game.js', () => ({
	GameRepository: class {
		listByGroup = mocks.listByGroup;
		getById = mocks.getById;
	}
}));
vi.mock('#lib/server/repositories/group.js', () => ({
	GroupRepository: class {
		list = mocks.listGroups;
	}
}));
vi.mock('#lib/server/repositories/player.js', () => ({
	PlayerRepository: class {
		getById = mocks.getPlayer;
	}
}));

describe('statistics fetch date filtering', () => {
	const dateRange = { start: new Date('2026-01-01Z'), end: new Date('2026-02-01Z') };

	beforeEach(() => {
		vi.resetAllMocks();
		mocks.listGroups.mockResolvedValue([{ id: 'group' }]);
		mocks.getPlayer.mockResolvedValue({ id: 'player', displayName: 'Player' });
		mocks.listByGroup.mockResolvedValue({
			ok: true,
			value: [
				{ id: 'before', createdAt: new Date('2025-12-31Z') },
				{ id: 'inside', createdAt: new Date('2026-01-01Z') },
				{ id: 'after', createdAt: new Date('2026-02-01Z') }
			]
		});
		mocks.getById.mockImplementation(async (id: string) => ({
			ok: true,
			value: {
				id,
				endedAt: new Date('2026-01-02Z'),
				isFinished: () => true,
				participants: [{ player: { id: 'player', getTruncatedDisplayName: () => 'Player' } }],
				rounds: [
					{
						roundNumber: 1,
						type: RoundType.Normal,
						eyesRe: 150,
						participants: [{ playerId: 'player', team: Team.RE, bonuses: [], calls: [] }],
						calculatePoints: () => [{ playerId: 'player', points: id === 'inside' ? 10 : 20 }]
					}
				]
			}
		}));
	});

	it('only loads games within the range for group statistics', async () => {
		const stats = await getGroupStatistics({ principalId: 'player', groupId: 'group', dateRange });
		expect(mocks.getById.mock.calls).toEqual([['inside', 'group']]);
		expect(stats.gamesCount).toBe(1);
		expect(stats.roundsCount).toBe(1);
	});

	it('only loads games within the range for player statistics', async () => {
		const stats = await getPlayerStatistics({ principalId: 'player', dateRange });
		expect(mocks.getById.mock.calls).toEqual([['inside', 'group']]);
		expect(stats.totalGames).toBe(1);
		expect(stats.totalRounds).toBe(1);
		expect(stats.avgPointsPerGame).toBe(10);
	});

	it('includes all games by default for both statistics pages', async () => {
		const group = await getGroupStatistics({ principalId: 'player', groupId: 'group' });
		const player = await getPlayerStatistics({ principalId: 'player' });
		expect(group.gamesCount).toBe(3);
		expect(group.roundsCount).toBe(3);
		expect(player.totalGames).toBe(3);
		expect(player.totalRounds).toBe(3);
	});
});
