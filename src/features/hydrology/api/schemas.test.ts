import { describe, expect, it } from 'vitest';
import { apiDailyHydrologySchema } from './schemas';

describe('sumber metrik panel harian', () => {
	it('nilai `source` yang belum dikenal tidak menggagalkan panel (pesan backend 15 Des 2026)', () => {
		const metric = { value: 1.2, unit: 'm3/s', label: 'Debit HJV', time: null };
		const parsed = apiDailyHydrologySchema.parse({
			tanggal: '2026-12-15',
			hulu: { tma_waduk: { ...metric, label: 'TMA Waduk', source: 'measured' } },
			dam: {},
			hilir: { debit_hjv: { ...metric, source: 'manual' } }
		});

		expect(parsed.hulu.tma_waduk.source).toBe('measured');
		expect(parsed.hilir.debit_hjv.source).toBe('derived');
	});
});
