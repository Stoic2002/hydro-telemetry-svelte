import { QueryClient } from '@tanstack/svelte-query';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { notificationStore } from '$shared/lib/notification.svelte';
import { hydrologyQueryKeys } from '../api/queries';
import { hydrologyRepository } from '../api/repository';
import type { MonthlyHydrology } from '../model';
import Harness from './MonthlyHydrologySheet.test-harness.svelte';

/**
 * Dulu efek pengisi form menulis `values` lalu membacanya lagi untuk baseline,
 * sehingga efeknya memicu dirinya sendiri sampai `effect_update_depth_exceeded`.
 * Di staging, menekan "Edit data" di Hidrologi Bulanan membuat seluruh halaman
 * jatuh ke "Halaman ini gagal ditampilkan".
 */

const RECORD: MonthlyHydrology = {
	id: 'row-1',
	pltaId: 'plta-1',
	year: 2026,
	month: 9,
	hydrologyPrediction: 'basah',
	hydrologyTarget: null,
	hydrologyActual: 'normal',
	images: {
		prediksi_sifat_hujan: null,
		prediksi_curah_hujan: null,
		realisasi_sifat_hujan: null,
		realisasi_curah_hujan: null
	},
	predictedProductionMwh: 423432,
	targetProductionMwh: 200,
	actualProductionMwh: null,
	predictedAccumulatedMwh: 358900,
	targetAccumulatedMwh: 391600,
	actualAccumulatedMwh: 432432,
	monthlyAchievement: { percentage: 211716, status: 'achieved' },
	accumulatedAchievement: { percentage: 91.7, status: 'not-achieved' },
	actualMonthlyAchievement: { percentage: null, status: null },
	actualAccumulatedAchievement: { percentage: null, status: null },
	statusLabels: { achieved: 'Tercapai', notAchieved: 'Tidak tercapai' },
	energyUnit: 'GWh',
	predictedInflow: null,
	targetInflow: null,
	actualInflow: null,
	inflowAchievement: { percentage: null, status: null },
	actualInflowAchievement: { percentage: null, status: null },
	inflowUnit: 'm³/s'
};

function renderSheet(record?: MonthlyHydrology) {
	const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	// Daftar kelas diisi langsung ke cache supaya test tidak memanggil server.
	queryClient.setQueryData(hydrologyQueryKeys.monthlyConditions(), [
		'Kering',
		'Normal Kering',
		'Normal',
		'Normal Basah',
		'Basah'
	]);
	const onError = vi.fn();
	render(Harness, { props: { queryClient, record, onError } });
	return { onError, queryClient };
}

describe('panel input hidrologi bulanan', () => {
	it('terbuka dengan isian dari data tersimpan tanpa galat render', async () => {
		const { onError } = renderSheet(RECORD);

		expect(await screen.findByLabelText('Target Produksi Energi Listrik')).toHaveValue(200);
		expect(screen.getByLabelText('Realisasi Akumulasi Produksi Energi Listrik')).toHaveValue(
			432432
		);
		// Tersimpan `basah` huruf kecil; dropdown menampilkan kelas bakunya.
		expect(screen.getByLabelText('Prediksi Hidrologi')).toHaveTextContent('Basah');
		expect(screen.getByLabelText('Realisasi Hidrologi')).toHaveTextContent('Normal');
		expect(onError).not.toHaveBeenCalled();
	});

	it('menunjukkan kondisi lama di luar kelas tanpa menyarankan menyimpannya ulang', async () => {
		renderSheet({ ...RECORD, hydrologyActual: 'serak' });

		expect(await screen.findByLabelText('Realisasi Hidrologi')).toHaveTextContent(
			'serak (bukan kelas baku)'
		);
		expect(screen.getByText(/Tersimpan "serak", bukan salah satu kelas/)).toBeInTheDocument();
	});

	it('kondisi yang belum diisi tampil sebagai "Belum diisi"', async () => {
		renderSheet();

		expect(await screen.findByLabelText('Prediksi Hidrologi')).toHaveTextContent('Belum diisi');
	});

	it('terbuka untuk periode yang belum punya data', async () => {
		const { onError } = renderSheet();

		expect(await screen.findByLabelText('Target Produksi Energi Listrik')).toHaveValue(null);
		expect(onError).not.toHaveBeenCalled();
	});

	it('memberi tahu bahwa angka tersimpan tidak bisa dikosongkan', async () => {
		const user = userEvent.setup();
		renderSheet(RECORD);

		const target = await screen.findByLabelText('Target Produksi Energi Listrik');
		expect(screen.queryByText(/Tidak bisa dikosongkan/)).not.toBeInTheDocument();
		await user.clear(target);

		expect(screen.getByText(/nilai tersimpan 200 tetap berlaku/)).toBeInTheDocument();
	});

	it('menyimpan tanpa angka yang dikosongkan tidak dilaporkan berhasil penuh, dan Overview disegarkan', async () => {
		const user = userEvent.setup();
		vi.spyOn(hydrologyRepository, 'upsertMonthly').mockResolvedValue(RECORD);
		const addToast = vi.spyOn(notificationStore, 'addToast');
		const { queryClient } = renderSheet(RECORD);
		const overview = hydrologyQueryKeys.monthlyOverview({ year: 2026, month: 1 });
		const total = hydrologyQueryKeys.monthlyTotal(2026);
		queryClient.setQueryData(overview, {});
		queryClient.setQueryData(total, []);

		await user.clear(await screen.findByLabelText('Target Produksi Energi Listrik'));
		await user.click(screen.getByRole('button', { name: 'Simpan Data' }));

		await vi.waitFor(() =>
			expect(addToast).toHaveBeenCalledWith({
				type: 'warning',
				message: expect.stringContaining('kecuali 1 angka yang dikosongkan')
			})
		);
		expect(queryClient.getQueryState(overview)?.isInvalidated).toBe(true);
		expect(queryClient.getQueryState(total)?.isInvalidated).toBe(true);
	});

	it('mempertahankan ketikan operator, bukan mengembalikannya ke data tersimpan', async () => {
		const user = userEvent.setup();
		const { onError } = renderSheet(RECORD);

		const target = await screen.findByLabelText('Target Produksi Energi Listrik');
		await user.clear(target);
		await user.type(target, '6400');

		expect(target).toHaveValue(6400);
		expect(onError).not.toHaveBeenCalled();
	});
});
