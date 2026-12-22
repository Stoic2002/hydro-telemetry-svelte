import { isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '$api/http';

const getById = vi.hoisted(() => vi.fn());
vi.mock('../../../../features/plta', async () => ({
	ensurePlantDetail: (_client: unknown, id: string) => getById(id),
	getPLTAErrorMessage: () => 'gangguan',
	getPlantDisplayName: (await import('../../../../features/plta/presentation')).getPlantDisplayName,
	isValidPLTAId: (id: string) => id.length === 36
}));
vi.mock('$core/query-client', () => ({ queryClient: {} }));
vi.mock('$core/guards', async () => {
	const { redirect } = await import('@sveltejs/kit');
	return {
		UNKNOWN_PLANT_NOTICE: 'tidak ditemukan',
		redirectWithNotice: (path: string) => redirect(307, path)
	};
});

const { load } = await import('./+layout');
const PLTA_ID = '11111111-1111-4111-8111-111111111111';
const run = (pltaId: string) =>
	load({ params: { pltaId }, parent: async () => ({}) } as never).catch(
		(caught: unknown) => caught
	);

describe('load PLTA aktif', () => {
	beforeEach(() => {
		getById.mockReset();
	});

	it.each([
		['id yang tidak ada di server', PLTA_ID],
		['id yang bentuknya rusak', 'salah']
	])('%s dialihkan ke Overview, bukan galat 500', async (_name, pltaId) => {
		getById.mockResolvedValue(null);
		const result = await run(pltaId);
		expect(isRedirect(result) && result.location).toBe('/dashboard/overview');
	});

	it('server terganggu tetap galat 503', async () => {
		getById.mockRejectedValue(new ApiError('gangguan', { status: 500, statusText: '' }));
		expect(await run(PLTA_ID)).toMatchObject({ status: 503 });
	});

	it('PLTA yang ada dibagikan ke halaman di bawahnya', async () => {
		getById.mockResolvedValue({ id: PLTA_ID, code: 'PLTA-001', name: 'PLTA Garung' });
		expect(await run(PLTA_ID)).toMatchObject({ activePLTA: { displayName: 'Garung' } });
	});
});
