import { QueryClient } from '@tanstack/svelte-query';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../api/http';
import type { FlowSchemeUnit, Plant } from '$features/plta';
import { pltaRepository } from '$features/plta/api/repository';
import Harness from './FlowSchemeSheet.test-harness.svelte';

/**
 * Yang dikunci: hanya unit yang diubah yang dikirim ke `PUT …/skema-debit`,
 * alamat meter diminta hanya bila wajib, dan `400` menampilkan alasan per unit.
 */

vi.mock('$features/plta/api/repository', () => ({
	pltaRepository: { getFlowSchemes: vi.fn(), updateFlowSchemes: vi.fn() }
}));
vi.mock('$features/audit/api/repository', () => ({
	auditRepository: { listUploads: vi.fn() }
}));
vi.mock('$features/hydrology/api/repository', () => ({ hydrologyRepository: {} }));

const repository = vi.mocked(pltaRepository);

const PBS: Plant = {
	id: '727c0a7e-2186-4c40-a995-62c7e4024ed5',
	code: 'PLTA-001',
	name: 'PB Soedirman',
	riverBasinId: '22222222-2222-4222-8222-222222222222',
	latitude: null,
	longitude: null,
	capacityMw: null,
	description: null,
	isActive: true,
	bebanToOutflowNum: 1,
	bebanToOutflowDen: 1,
	order: 1,
	constants: {}
};

function unit(patch: Partial<FlowSchemeUnit>): FlowSchemeUnit {
	return {
		unit: 1,
		station: 'T1',
		scheme: 'debit_terukur',
		source: { protocol: 'opcua', address: 'ns=2;s=PB01.FLOW' },
		referenceSwc: 4.2,
		referenceSwcOrigin: 'swc_units',
		load: { station: 'PB01', active: true },
		lastFlow: { time: '2026-12-15T09:00:00+07:00', value: 40.5 },
		meterBackup: null,
		note: '',
		...patch
	};
}

const UNITS = [
	unit({}),
	unit({
		unit: 3,
		station: 'T3',
		scheme: 'swc_konstan',
		source: null,
		lastFlow: null,
		meterBackup: { protocol: 'opcua', address: 'ns=2;s=PB03.PLACEHOLDER', active: false }
	})
];

function renderSheet() {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const onClose = vi.fn();
	render(Harness, { props: { queryClient, plant: PBS, onClose } });
	return { onClose };
}

beforeEach(() => {
	vi.clearAllMocks();
	repository.getFlowSchemes.mockResolvedValue({ pltaId: PBS.id, units: UNITS, warnings: [] });
});

describe('sheet skema debit', () => {
	it('mengirim hanya unit yang dialihkan', async () => {
		const user = userEvent.setup();
		repository.updateFlowSchemes.mockResolvedValue({ pltaId: PBS.id, units: UNITS, warnings: [] });
		const { onClose } = renderSheet();

		const unit1 = await screen.findByRole('radiogroup', { name: 'Skema debit unit 1' });
		expect(screen.getByText('Tidak ada bacaan 7 hari')).toBeInTheDocument();
		await user.click(
			Array.from(unit1.querySelectorAll('button')).find((b) => b.textContent?.includes('SWC'))!
		);
		await user.click(screen.getByRole('button', { name: 'Simpan' }));

		await waitFor(() =>
			expect(repository.updateFlowSchemes).toHaveBeenCalledWith(PBS.id, {
				1: { scheme: 'swc_konstan' }
			})
		);
		await waitFor(() => expect(onClose).toHaveBeenCalled());
	});

	it('placeholder belum pernah aktif: alamat meter wajib, galat 400 tampil per unit', async () => {
		const user = userEvent.setup();
		repository.updateFlowSchemes.mockRejectedValue(
			new ApiError('Bad Request', {
				status: 400,
				statusText: 'Bad Request',
				url: '/api/v1/plta/x/skema-debit',
				details: {
					pesan: 'Skema tidak dapat dialihkan.',
					tidak_dikenal: [],
					tidak_dapat: { 3: 'Alamat sudah dipakai tag aktif lain.' }
				}
			})
		);
		renderSheet();

		const unit3 = await screen.findByRole('radiogroup', { name: 'Skema debit unit 3' });
		await user.click(
			Array.from(unit3.querySelectorAll('button')).find((b) => b.textContent?.includes('terukur'))!
		);
		const address = screen.getByRole('textbox', { name: /Node ID/ });
		expect(address).toHaveValue('ns=2;s=PB03.PLACEHOLDER');
		await user.clear(address);
		await user.type(address, 'ns=2;s=PB03.FLOW');
		await user.click(screen.getByRole('button', { name: 'Simpan' }));

		await waitFor(() =>
			expect(repository.updateFlowSchemes).toHaveBeenCalledWith(PBS.id, {
				3: {
					scheme: 'debit_terukur',
					source: { protocol: 'opcua', address: 'ns=2;s=PB03.FLOW', scale: 1, offset: 0 }
				}
			})
		);
		expect(
			await screen.findByText('Unit 3: Alamat sudah dipakai tag aktif lain.')
		).toBeInTheDocument();
	});
});
