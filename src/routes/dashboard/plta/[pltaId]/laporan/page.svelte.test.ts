import { QueryClient } from '@tanstack/svelte-query';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '$features/auth';
import type { Plant } from '$features/plta';
import { pltaRepository } from '$features/plta/api/repository';
import { reportsRepository } from '$features/reports/api/repository';
import Harness from './ReportsPage.test-harness.svelte';

vi.mock('$features/plta/api/repository', () => ({
	pltaRepository: { listTags: vi.fn(), listParameters: vi.fn() }
}));
vi.mock('$features/reports/api/repository', () => ({ reportsRepository: { list: vi.fn() } }));
vi.mock('$features/plta/components/PlantSwitcher.svelte', async () => ({
	default: (await import('../telemetering/bulanan/PlantSwitcherStub.test-harness.svelte')).default
}));
// Tombol Excel per jam memuat daftar tren sendiri; tidak relevan di sini.
vi.mock('./TimeseriesQuickDownload.svelte', async () => ({
	default: (await import('../telemetering/bulanan/PlantSwitcherStub.test-harness.svelte')).default
}));

const active = (id: string, name: string) => ({
	pltaId: id,
	plant: { id, code: name, name } as Plant,
	displayName: name
});

const tag = {
	parameter: 'inflow',
	station: '',
	unit: 'm3/s'
};

beforeEach(() => {
	vi.mocked(pltaRepository.listTags).mockResolvedValue({
		items: [tag],
		total: 1,
		page: 1,
		pages: 1,
		limit: 200
	} as never);
	vi.mocked(pltaRepository.listParameters).mockResolvedValue([]);
	vi.mocked(reportsRepository.list).mockResolvedValue({
		items: [],
		total: 0,
		page: 1,
		pages: 1,
		limit: 10
	} as never);
	authStore.user = {
		id: 'user-1',
		name: 'Uji',
		username: 'uji',
		email: 'uji@contoh.id',
		role: 'Operator PLTA',
		accessPLTA: [],
		status: 'Aktif'
	};
});

describe('Buat Laporan', () => {
	it('pilihan parameter tidak terbawa ke PLTA lain', async () => {
		const user = userEvent.setup();
		const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
		const view = render(Harness, {
			props: { queryClient, activePLTA: active('11111111-1111-4111-8111-111111111111', 'Garung') }
		});

		await user.click((await screen.findAllByRole('button', { name: 'Buat Laporan' }))[0]);
		const checkbox = await screen.findByRole('checkbox', { name: /Inflow/ });
		await user.click(checkbox);
		expect(checkbox).toBeChecked();
		expect(screen.getByText(/m³\/s/)).toBeInTheDocument();

		await view.rerender({
			activePLTA: active('22222222-2222-4222-8222-222222222222', 'Timo')
		});
		expect(await screen.findByRole('checkbox', { name: /Inflow/ })).not.toBeChecked();
	});
});
