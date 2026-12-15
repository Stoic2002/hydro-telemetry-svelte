import { QueryClient } from '@tanstack/svelte-query';
import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { trendsRepository } from '../api/repository';
import Harness from './TrendListSheet.test-harness.svelte';

/**
 * Yang dikunci (permintaan Robi 15 Des 2026): menambah metrik lewat tombol
 * **Tambah** — bukan langsung saat dipilih — dan membuang item lewat
 * konfirmasi, bukan sekali klik ×.
 */

vi.mock('../api/repository', () => ({
	trendsRepository: {
		getPlantTrendList: vi.fn(),
		getTrendCatalog: vi.fn(),
		updatePlantTrendList: vi.fn()
	}
}));

const repository = vi.mocked(trendsRepository);

beforeEach(() => {
	vi.clearAllMocks();
	document.body.removeAttribute('style');
	repository.getPlantTrendList.mockResolvedValue({
		pltaId: 'plta-1',
		isConfigured: true,
		items: [
			{
				id: 'item-1',
				key: 'tma_waduk',
				order: 0,
				group: null,
				label: 'TMA Waduk',
				isLabelCustom: false,
				unit: 'mdpl',
				panel: 'hulu',
				source: 'measured'
			}
		],
		charts: [{ title: 'TMA Waduk', group: null, itemIds: ['item-1'] }]
	});
	repository.getTrendCatalog.mockResolvedValue({
		pltaId: 'plta-1',
		candidates: [
			{
				key: 'tma_waduk',
				label: 'TMA Waduk',
				unit: 'mdpl',
				panel: 'hulu',
				source: 'measured',
				kind: 'satu',
				isRainfall: false,
				lastDataDate: '2026-12-15',
				isUsed: true
			},
			{
				key: 'inflow',
				label: 'Inflow',
				unit: 'm3/s',
				panel: 'hulu',
				source: 'derived',
				kind: 'satu',
				isRainfall: false,
				lastDataDate: '2026-12-15',
				isUsed: false
			}
		],
		unavailable: {}
	});
});

function renderSheet() {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	render(Harness, { props: { queryClient } });
}

describe('Atur daftar tren', () => {
	it('tombol Tambah mati sampai ada metrik yang dipilih', async () => {
		renderSheet();
		expect(await screen.findByText('1 dari maks. 50 item')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Tambah' })).toBeDisabled();
	});

	it('membuang item hanya sesudah dikonfirmasi', async () => {
		const user = userEvent.setup();
		renderSheet();

		await user.click(await screen.findByRole('button', { name: 'Buang TMA Waduk dari daftar' }));
		const dialog = await screen.findByRole('alertdialog', { name: 'Buang dari daftar tren?' });
		expect(screen.getByText('1 dari maks. 50 item')).toBeInTheDocument();

		await user.click(within(dialog).getByRole('button', { name: 'Batal' }));
		await waitFor(() => expect(dialog).not.toBeInTheDocument());
		expect(screen.getByText('1 dari maks. 50 item')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Buang TMA Waduk dari daftar' }));
		await user.click(await screen.findByRole('button', { name: 'Buang' }));
		expect(await screen.findByText('0 dari maks. 50 item')).toBeInTheDocument();
	});
});
