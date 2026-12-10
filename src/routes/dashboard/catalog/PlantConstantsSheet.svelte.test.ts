import { QueryClient } from '@tanstack/svelte-query';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { auditRepository } from '$features/audit/api/repository';
import type { Plant } from '$features/plta';
import { hydrologyRepository } from '$features/hydrology/api/repository';
import { pltaRepository } from '$features/plta/api/repository';
import Harness from './PlantConstantsSheet.test-harness.svelte';

/**
 * Yang dikunci: sheet hanya mengirim kunci yang diubah ke
 * `PATCH /plta/{id}/constants` (server mengubah per kunci; kunci lain tetap),
 * dan riwayat perubahan dibaca dengan nama layar.
 */

vi.mock('$features/plta/api/repository', () => ({
	pltaRepository: { updatePlantConstants: vi.fn() }
}));
vi.mock('$features/audit/api/repository', () => ({
	auditRepository: { listUploads: vi.fn() }
}));
vi.mock('$features/hydrology/api/repository', () => ({
	hydrologyRepository: { getDaily: vi.fn() }
}));

const repository = vi.mocked(pltaRepository);
const audit = vi.mocked(auditRepository);
const hydrology = vi.mocked(hydrologyRepository);

const KETENGER: Plant = {
	id: '58375863-ffb4-4a64-9f22-c98837d2f2f6',
	code: 'PLTA-KTG1',
	name: 'Ketenger',
	riverBasinId: '22222222-2222-4222-8222-222222222222',
	latitude: null,
	longitude: null,
	capacityMw: null,
	description: null,
	isActive: true,
	bebanToOutflowNum: 204,
	bebanToOutflowDen: 180,
	order: null,
	constants: {
		tma_limpas: 131,
		swc: 1.75,
		n_units: 4,
		swc_units: [{ unit: 1, swc: 1.85 }]
	}
};

function renderSheet() {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const onClose = vi.fn();
	render(Harness, { props: { queryClient, plant: KETENGER, onClose } });
	return { onClose };
}

beforeEach(() => {
	document.body.removeAttribute('style');
	vi.clearAllMocks();
	// Nilai berlaku: TMA limpas ditimpa Input data, SWC sama dengan dasar.
	hydrology.getDaily.mockResolvedValue({
		daily: null,
		dmnUnits: [],
		effectiveConstants: { tma_limpas: 131.4, swc: 1.75 }
	});
	audit.listUploads.mockResolvedValue({
		items: [
			{
				id: 'a1',
				createdAt: '2026-12-09T12:44:59+07:00',
				kind: 'konstanta',
				action: 'ubah',
				userId: 'u1',
				username: 'test',
				pltaId: KETENGER.id,
				pltaCode: KETENGER.code,
				parameter: null,
				station: null,
				fileName: null,
				count: 1,
				periodStart: null,
				periodEnd: null,
				details: { sebelum: { tma_hilir_maks: 999.5 }, sesudah: { tma_hilir_maks: null } }
			}
		],
		total: 1,
		page: 1,
		limit: 5,
		pages: 1
	});
});

describe('sheet Konstanta PLTA', () => {
	it('mengirim hanya kunci yang diubah', async () => {
		const user = userEvent.setup();
		repository.updatePlantConstants.mockResolvedValue(KETENGER);
		const { onClose } = renderSheet();

		const save = screen.getByRole('button', { name: 'Simpan' });
		expect(save).toBeDisabled();

		const swc = screen.getByRole('spinbutton', { name: /SWC acuan PLTA/ });
		await user.clear(swc);
		await user.type(swc, '1.8');
		await user.click(screen.getAllByRole('button', { name: 'Tambah unit' })[0]);
		await user.type(screen.getByRole('spinbutton', { name: 'SWC baris 2' }), '1.65');
		await user.click(save);

		await waitFor(() =>
			expect(repository.updatePlantConstants).toHaveBeenCalledWith(KETENGER.id, {
				swc: 1.8,
				swc_units: [
					{ unit: 1, swc: 1.85 },
					{ unit: 2, swc: 1.65 }
				]
			})
		);
		await waitFor(() => expect(onClose).toHaveBeenCalled());
	});

	it('menahan nomor unit ganda tanpa memanggil server', async () => {
		const user = userEvent.setup();
		renderSheet();

		await user.click(screen.getAllByRole('button', { name: 'Tambah unit' })[0]);
		const unit = screen.getByRole('spinbutton', { name: 'Nomor unit baris 2' });
		await user.clear(unit);
		await user.type(unit, '1');
		await user.type(screen.getByRole('spinbutton', { name: 'SWC baris 2' }), '2');
		await user.click(screen.getByRole('button', { name: 'Simpan' }));

		expect(await screen.findByText('Unit 1 tercantum dua kali.')).toBeInTheDocument();
		expect(repository.updatePlantConstants).not.toHaveBeenCalled();
	});

	it('menampilkan riwayat perubahan dengan nama layar', async () => {
		renderSheet();

		expect(await screen.findByText('Batas maksimal TMA hilir')).toBeInTheDocument();
		expect(screen.getByText('999,5 mdpl')).toBeInTheDocument();
	});
});

describe('nilai berlaku', () => {
	it('ditulis hanya di bawah konstanta yang ditimpa Input data', async () => {
		renderSheet();

		expect(await screen.findByText(/131,4 mdpl/)).toBeInTheDocument();
		expect(screen.getAllByText(/^Berlaku:/)).toHaveLength(1);
	});
});
