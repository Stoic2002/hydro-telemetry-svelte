import { QueryClient } from '@tanstack/svelte-query';
import { render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyHydrologyPanel } from '../model';
import DailyQueryHarness from './DailyQuery.test-harness.svelte';
import { DAILY_REFRESH_MS } from './queries';
import { hydrologyRepository } from './repository';

vi.mock('./repository', () => ({ hydrologyRepository: { getDaily: vi.fn() } }));

const getDaily = vi.mocked(hydrologyRepository.getDaily);
const PLTA_ID = '11111111-1111-4111-8111-111111111111';

const panel = (date: string) => ({ daily: { date } }) as unknown as DailyHydrologyPanel;

function renderQuery(isLive: boolean) {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(DailyQueryHarness, { queryClient, pltaId: PLTA_ID, isLive });
}

describe('penyegaran panel harian', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		getDaily.mockReset();
	});
	afterEach(() => vi.useRealTimers());

	it('panel yang dipantau dimuat ulang tiap menit dan berganti hari sendiri', async () => {
		getDaily.mockResolvedValueOnce(panel('2026-12-22')).mockResolvedValue(panel('2026-12-23'));
		renderQuery(true);

		await vi.advanceTimersByTimeAsync(10);
		expect(screen.getByTestId('date').textContent).toBe('2026-12-22');

		await vi.advanceTimersByTimeAsync(DAILY_REFRESH_MS);
		expect(getDaily).toHaveBeenCalledTimes(2);
		expect(screen.getByTestId('date').textContent).toBe('2026-12-23');
	});

	it('gagal menyegarkan tidak mengosongkan panel yang sudah tampil', async () => {
		getDaily.mockResolvedValueOnce(panel('2026-12-22')).mockRejectedValue(new Error('putus'));
		renderQuery(true);

		await vi.advanceTimersByTimeAsync(10);
		await vi.advanceTimersByTimeAsync(DAILY_REFRESH_MS);
		expect(getDaily).toHaveBeenCalledTimes(2);
		expect(screen.getByTestId('date').textContent).toBe('2026-12-22');
	});

	it('pemanggil lain tidak ikut meminta berkala', async () => {
		getDaily.mockResolvedValue(panel('2026-12-22'));
		renderQuery(false);

		await vi.advanceTimersByTimeAsync(5 * DAILY_REFRESH_MS);
		expect(getDaily).toHaveBeenCalledTimes(1);
	});
});
