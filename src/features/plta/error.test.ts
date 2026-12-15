import { describe, expect, it } from 'vitest';
import { ApiError } from '../../api/http';
import {
	getFlowSchemeSaveErrorDetail,
	getRiverBasinDeleteErrorMessage,
	getTagSaveErrorDetail,
	getTagTestErrorDetail
} from './error';

function apiError(status: number, details: unknown, message = 'Bad Request') {
	return new ApiError(message, { status, statusText: message, details, url: '/api/v1/tags' });
}

describe('galat tag baru', () => {
	it('409: kombinasi PLTA, parameter, dan station sudah terdaftar', () => {
		expect(getTagSaveErrorDetail(apiError(409, null, 'Conflict')).message).toContain(
			'sudah terdaftar'
		);
	});

	it('409: node OPC UA sudah dipakai tag aktif lain — pesan server yang tampil', () => {
		const message = "Node sudah dipakai tag aktif PLTA-001: total_outflow @ 'T1'";
		expect(getTagSaveErrorDetail(apiError(409, null, message)).message).toBe(message);
	});

	it('400: menampilkan setiap masalah dari server', () => {
		const detail = getTagSaveErrorDetail(
			apiError(400, { pesan: 'Konfigurasi tak sah', masalah: ['address kosong', 'scale 0'] })
		);

		expect(detail).toEqual({
			message: 'Konfigurasi tag ditolak server.',
			problems: ['address kosong', 'scale 0']
		});
	});

	it('400 tanpa daftar masalah memakai pesan server', () => {
		expect(getTagSaveErrorDetail(apiError(400, 'PLTA tak dikenal', 'PLTA tak dikenal'))).toEqual({
			message: 'PLTA tak dikenal',
			problems: []
		});
	});
});

describe('galat hapus Wilayah Sungai', () => {
	it('409: masih membawahi PLTA', () => {
		expect(getRiverBasinDeleteErrorMessage(apiError(409, null, 'Conflict'))).toContain(
			'masih membawahi PLTA'
		);
	});

	it('404: sudah terhapus', () => {
		expect(getRiverBasinDeleteErrorMessage(apiError(404, null, 'Not Found'))).toContain(
			'sudah terhapus'
		);
	});
});

describe('galat skema debit', () => {
	it('400: alasan per unit, tidak ada yang diubah', () => {
		const detail = getFlowSchemeSaveErrorDetail(
			apiError(
				400,
				{
					pesan: 'Skema tidak dapat dialihkan.',
					tidak_dikenal: [9],
					tidak_dapat: { 2: 'Belum ada SWC acuan.' }
				},
				'Bad Request'
			)
		);

		expect(detail.message).toBe('Skema tidak dapat dialihkan. Tidak ada unit yang diubah.');
		expect(detail.problems).toEqual([
			'Unit 2: Belum ada SWC acuan.',
			'Unit 9: tidak ada di PLTA ini'
		]);
	});

	it('403: hanya admin', () => {
		expect(getFlowSchemeSaveErrorDetail(apiError(403, null, 'Forbidden')).message).toContain(
			'admin'
		);
	});
});

describe('galat uji sumber', () => {
	it('galat khusus OPC punya kalimatnya sendiri', () => {
		expect(getTagTestErrorDetail(apiError(503, null, 'Service Unavailable')).message).toContain(
			'tidak tersambung'
		);
		expect(getTagTestErrorDetail(apiError(504, null, 'Gateway Timeout')).message).toContain(
			'tidak menjawab'
		);
		expect(getTagTestErrorDetail(apiError(429, null, 'Too Many Requests')).message).toContain(
			'Antrean uji'
		);
	});
});
