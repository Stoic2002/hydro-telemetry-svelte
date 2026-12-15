import { describe, expect, it } from 'vitest';
import {
	flowSchemeDraftsFrom,
	hasFlowSchemeChanges,
	needsMeterSource,
	parseFlowSchemeDrafts
} from './flow-scheme-form';
import type { FlowSchemeUnit } from './model';

function unit(patch: Partial<FlowSchemeUnit>): FlowSchemeUnit {
	return {
		unit: 1,
		station: 'T1',
		scheme: 'debit_terukur',
		source: { protocol: 'opcua', address: 'ns=2;s=T1.FLOW' },
		referenceSwc: 4.2,
		referenceSwcOrigin: 'swc',
		load: { station: 'PB01', active: true },
		lastFlow: { time: '2026-12-15T09:00:00+07:00', value: 40 },
		meterBackup: null,
		note: '',
		...patch
	};
}

describe('skema debit unit', () => {
	it('draf awal = skema sekarang, alamat meter dari cadangan lalu meter yang dibaca', () => {
		const drafts = flowSchemeDraftsFrom([
			unit({}),
			unit({
				unit: 2,
				scheme: 'swc_konstan',
				source: null,
				meterBackup: { protocol: 'opcua', address: 'ns=2;s=T2.FLOW', active: true }
			})
		]);

		expect(drafts[1]).toMatchObject({
			scheme: 'debit_terukur',
			meter: { address: 'ns=2;s=T1.FLOW' }
		});
		expect(drafts[2]).toMatchObject({
			scheme: 'swc_konstan',
			meter: { address: 'ns=2;s=T2.FLOW' }
		});
		expect(hasFlowSchemeChanges([unit({})], drafts)).toBe(false);
	});

	it('alamat meter wajib hanya bila tidak ada meter lama yang aktif', () => {
		expect(needsMeterSource(unit({ scheme: 'swc_konstan' }), 'debit_terukur')).toBe(true);
		expect(
			needsMeterSource(
				unit({
					scheme: 'swc_konstan',
					meterBackup: { protocol: 'opcua', address: 'ns=2;s=x', active: true }
				}),
				'debit_terukur'
			)
		).toBe(false);
		expect(needsMeterSource(unit({ scheme: null }), 'swc_konstan')).toBe(false);
	});

	it('hanya unit yang berubah yang dikirim; cadangan aktif yang tidak disentuh dikirim tanpa sumber', () => {
		const units = [
			unit({}),
			unit({ unit: 2, scheme: 'debit_terukur' }),
			unit({
				unit: 3,
				scheme: 'swc_konstan',
				meterBackup: { protocol: 'opcua', address: 'ns=2;s=T3.FLOW', active: true }
			})
		];
		const drafts = flowSchemeDraftsFrom(units);
		drafts[1].scheme = 'swc_konstan';
		drafts[3].scheme = 'debit_terukur';

		const parsed = parseFlowSchemeDrafts(units, drafts);

		expect(parsed).toMatchObject({
			ok: true,
			changes: { 1: { scheme: 'swc_konstan' }, 3: { scheme: 'debit_terukur' } }
		});
		expect(parsed.ok && parsed.changes[2]).toBeFalsy();
	});

	it('placeholder tanpa cadangan aktif wajib diisi alamat; skala 0 ditolak', () => {
		const units = [
			unit({
				scheme: 'swc_konstan',
				meterBackup: { protocol: 'opcua', address: 'ns=2;s=KDO.T1.OUTFLOW', active: false }
			})
		];
		const drafts = flowSchemeDraftsFrom(units);
		drafts[1].scheme = 'debit_terukur';
		drafts[1].meter.address = ' ';
		drafts[1].meter.scale = 0;

		expect(parseFlowSchemeDrafts(units, drafts)).toEqual({
			ok: false,
			errors: { 1: { address: 'Isi alamat meter.', scale: 'Skala tidak boleh 0.' } }
		});

		drafts[1].meter.address = 'ns=2;s=KDO.T1.FLOW';
		drafts[1].meter.scale = 1;
		expect(parseFlowSchemeDrafts(units, drafts)).toMatchObject({
			ok: true,
			changes: {
				1: {
					scheme: 'debit_terukur',
					source: { protocol: 'opcua', address: 'ns=2;s=KDO.T1.FLOW', scale: 1, offset: 0 }
				}
			}
		});
	});

	it('SWC konstan ditahan bila belum ada SWC acuan', () => {
		const units = [unit({ referenceSwc: null })];
		const drafts = flowSchemeDraftsFrom(units);
		drafts[1].scheme = 'swc_konstan';

		const parsed = parseFlowSchemeDrafts(units, drafts);

		expect(parsed.ok).toBe(false);
		expect(parsed.errors[1].scheme).toContain('Konstanta');
	});
});
