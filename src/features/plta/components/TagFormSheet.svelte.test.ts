import { QueryClient } from '@tanstack/svelte-query';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pltaRepository } from '../api/repository';
import type { PlantTag } from '../model';
import Harness from './TagFormSheet.test-harness.svelte';

vi.mock('../api/repository', () => ({
	pltaRepository: {
		createTag: vi.fn(),
		updateTag: vi.fn(),
		listParameters: vi.fn(),
		listProtocols: vi.fn(),
		testTagSource: vi.fn()
	}
}));

const repository = vi.mocked(pltaRepository);

function renderSheet(tag: PlantTag | null = null) {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	render(Harness, { props: { queryClient, tag } });
}

const SQL_TAG: PlantTag = {
	id: '33333333-3333-4333-8333-333333333333',
	pltaId: '11111111-1111-4111-8111-111111111111',
	parameter: 'water_level',
	station: 'AWLR-MERAWU',
	protocol: 'sql',
	address: 'SELECT water_level FROM kks_sensor_tide WHERE id_sensor_tide = 2',
	httpHeaders: {},
	valuePath: null,
	timestampPath: null,
	scale: 1,
	offset: 0,
	unit: 'm',
	enabled: true,
	label: 'Sungai Merawu',
	minValid: null,
	maxValid: null,
	panel: null,
	formula: null
};

beforeEach(() => {
	document.body.removeAttribute('style');
	vi.clearAllMocks();
	repository.listParameters.mockResolvedValue([]);
	repository.listProtocols.mockResolvedValue([
		{
			key: 'modbus',
			label: 'Modbus TCP',
			description: '',
			addressFormat: '<register> atau <unit>:<register>',
			addressExamples: ['100'],
			effective: 'siklus poll berikutnya (tiap 60 detik)',
			active: false,
			envPlaceholders: []
		}
	]);
});

describe('sheet tambah parameter', () => {
	it('bawaan input manual: alamat terisi upload dan tanpa bidang REST', () => {
		renderSheet();

		expect(screen.getByRole('textbox', { name: 'Alamat' })).toHaveValue('upload');
		expect(screen.queryByRole('textbox', { name: /Header HTTP/ })).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Tambah' })).toBeDisabled();
	});

	it('isian tanpa parameter ditahan di form, tanpa permintaan ke server', async () => {
		const user = userEvent.setup();
		renderSheet();

		await user.type(screen.getByRole('textbox', { name: /Station/ }), 'G1');
		await user.click(screen.getByRole('button', { name: 'Tambah' }));

		expect(await screen.findByText('Pilih parameter.')).toBeInTheDocument();
		expect(repository.createTag).not.toHaveBeenCalled();
	});
});

describe('sheet ubah parameter (Swagger 10 Des 2026)', () => {
	it('identitas terkunci dan Simpan mati sebelum ada perubahan', () => {
		renderSheet(SQL_TAG);

		expect(screen.getByRole('heading', { name: 'Ubah parameter' })).toBeInTheDocument();
		expect(screen.getByRole('textbox', { name: /Station/ })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Simpan' })).toBeDisabled();
	});

	it('hanya bidang yang diubah yang dikirim', async () => {
		const user = userEvent.setup();
		repository.updateTag.mockResolvedValue({ ...SQL_TAG, label: 'Merawu' });
		renderSheet(SQL_TAG);

		const label = screen.getByRole('textbox', { name: /Nama tampilan/ });
		await user.clear(label);
		await user.type(label, 'Merawu');
		await user.click(screen.getByRole('button', { name: 'Simpan' }));

		expect(repository.updateTag).toHaveBeenCalledWith(SQL_TAG.id, { label: 'Merawu' });
	});

	it('memperingatkan protokol yang kliennya tidak menyala di server', async () => {
		renderSheet({ ...SQL_TAG, protocol: 'modbus', address: '100' });

		expect(await screen.findByText(/Klien Modbus TCP tidak menyala/)).toBeInTheDocument();
		expect(screen.getByRole('textbox', { name: 'Register' })).toHaveAttribute('placeholder', '100');
	});

	it('parameter kustom: nama wajib dan station menjadi KODE', () => {
		renderSheet({
			...SQL_TAG,
			parameter: 'kustom',
			station: 'DEBIT_IRIGASI_KANAN',
			label: 'Debit Irigasi Kanan'
		});

		expect(screen.getByLabelText('Nama parameter baru')).toHaveValue('Debit Irigasi Kanan');
		expect(screen.getByLabelText('KODE (opsional)')).toBeDisabled();
	});

	it('Uji sumber membaca isian REST tanpa menyimpan', async () => {
		const user = userEvent.setup();
		repository.testTagSource.mockResolvedValue({
			isSuccess: true,
			protocol: 'rest',
			rawValue: 12.5,
			value: 12.5,
			quality: 'good',
			sourceTime: null,
			durationMs: 120,
			message: 'OK — nilai terbaca: 12.5',
			details: { httpStatus: 200, excerpt: null, list: null, status: null, valueType: null }
		});
		renderSheet({
			...SQL_TAG,
			protocol: 'rest',
			address: 'https://contoh.example/api/awlr',
			valuePath: 'data.tma'
		});

		await user.click(screen.getByRole('button', { name: 'Uji sumber' }));

		expect(await screen.findByText('OK — nilai terbaca: 12.5')).toBeInTheDocument();
		expect(repository.testTagSource).toHaveBeenCalledWith(
			expect.objectContaining({ protocol: 'rest', valuePath: 'data.tma', listKey: null })
		);
		expect(repository.createTag).not.toHaveBeenCalled();
		expect(repository.updateTag).not.toHaveBeenCalled();
	});

	it('parameter resmi tidak menawarkan pilihan Panel', () => {
		renderSheet(SQL_TAG);
		expect(screen.getByText(/Ditentukan server untuk parameter ini/)).toBeInTheDocument();
	});
});
