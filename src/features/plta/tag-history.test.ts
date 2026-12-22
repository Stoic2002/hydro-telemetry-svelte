import { describe, expect, it } from 'vitest';
import { tagChangeLines } from './tag-history';

/** Bentuk `rincian` diambil dari audit staging 10 Des 2026. */
describe('riwayat konfigurasi tag', () => {
	it('ubah: hanya bidang yang berubah, sebelum → sesudah', () => {
		expect(
			tagChangeLines('ubah', {
				sebelum: { address: 'ns=2;s=PLTA001.inflow', enabled: false },
				sesudah: { address: 'ns=2;s=MRC_TCP.PB00SW.INFLOW_1H', enabled: true }
			})
		).toStrictEqual([
			{
				key: 'address',
				label: 'Alamat',
				before: 'ns=2;s=PLTA001.inflow',
				after: 'ns=2;s=MRC_TCP.PB00SW.INFLOW_1H'
			},
			{ key: 'enabled', label: 'Status', before: 'Nonaktif', after: 'Aktif' }
		]);
	});

	it('buat: ringkasan protokol, alamat, satuan, dan status saja', () => {
		const lines = tagChangeLines('buat', {
			sesudah: {
				label: 'Sungai Merawu',
				protocol: 'sql',
				address: 'SELECT 1',
				scale: 1,
				offset: 0,
				unit: 'm',
				enabled: true,
				panel: null,
				rumus: null
			}
		});
		expect(lines.map((line) => [line.label, line.before, line.after])).toStrictEqual([
			['Protokol', null, 'SQL'],
			['Alamat', null, 'SELECT 1'],
			['Satuan', null, 'm'],
			['Status', null, 'Aktif']
		]);
	});

	it('rumus ditampilkan sebagai ekspresinya; rincian kosong = tanpa baris', () => {
		expect(
			tagChangeLines('ubah', {
				sebelum: { rumus: { ekspresi: 'a + b', variabel: {} } },
				sesudah: { rumus: { ekspresi: 'a * b', variabel: {} } }
			})
		).toStrictEqual([{ key: 'rumus', label: 'Rumus', before: 'a + b', after: 'a * b' }]);
		expect(tagChangeLines('hapus', null)).toStrictEqual([]);
	});

	it('bidang berisi objek menampilkan alamatnya, bukan "[object Object]"', () => {
		const lines = tagChangeLines('ubah', {
			sebelum: { sumber_cadangan: null },
			sesudah: { sumber_cadangan: { protocol: 'opcua', address: 'ns=2;s=PB03.flow' } }
		});
		expect(lines).toStrictEqual([
			{
				key: 'sumber_cadangan',
				label: 'Meter cadangan',
				before: '—',
				after: 'ns=2;s=PB03.flow'
			}
		]);
		expect(tagChangeLines('ubah', { sesudah: { sumber_cadangan: { aktif: true } } })[0].after).toBe(
			'{"aktif":true}'
		);
	});
});
