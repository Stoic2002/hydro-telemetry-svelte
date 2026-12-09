import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import HydrologyMetricCard from './HydrologyMetricCard.svelte';
import type { MetricRow } from './presentation';

function row(index: number, isStale = false): MetricRow {
	return {
		key: `metric_${index}`,
		label: `Parameter ${index}`,
		value: '1',
		source: 'Realtime',
		sourceType: 'api',
		freshness: isStale
			? { level: 'stale', ageLabel: '4 hari lalu', measuredAt: '2026-09-21T08:00:00Z' }
			: undefined
	};
}

describe('kartu zona dalam tampilan ringkas', () => {
	it('tetap menampilkan sensor basi di luar lima baris pertama', () => {
		// Banner ringkasan menautkan ke baris ini; bila tersembunyi, tautannya
		// tidak menemukan apa-apa — dan sensor yang berhenti ikut tak terlihat.
		const rows = [1, 2, 3, 4, 5, 6, 7].map((index) => row(index, index === 7));
		render(HydrologyMetricCard, {
			props: { zone: 'upstream', sections: [{ title: 'Hulu', rows }] }
		});

		// Kata terakhir label dibungkus elemen sendiri bersama penanda sumber,
		// jadi baris dicari lewat id-nya, bukan teks label utuh.
		expect(document.getElementById('metric-metric_7')).toHaveTextContent('Parameter 7');
		expect(document.getElementById('metric-metric_6')).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Lihat semua (7)' })).toBeInTheDocument();
	});
});

describe('kontrol zona yang ditempelkan ke sebuah baris', () => {
	const control = createRawSnippet(() => ({
		render: () => '<div data-testid="unit-picker">Unit beban penuh</div>'
	}));

	// Pembungkus kontrol bersaudara dengan baris metrik.
	function precedingLabel() {
		const wrapper = screen.getByTestId('unit-picker').parentElement;
		return wrapper?.previousElementSibling?.textContent ?? null;
	}

	function followingLabel() {
		const wrapper = screen.getByTestId('unit-picker').parentElement;
		return wrapper?.nextElementSibling?.textContent ?? null;
	}

	it('tampil tepat di atas baris tujuannya bila baris itu terlihat (review 13 Nov 2026)', () => {
		const rows = [1, 2, 3].map((index) => row(index));
		render(HydrologyMetricCard, {
			props: {
				zone: 'upstream',
				sections: [{ title: 'Hulu', rows }],
				zoneControl: control,
				zoneControlBeforeKey: 'metric_2'
			}
		});

		expect(followingLabel()).toContain('Parameter 2');
		expect(precedingLabel()).toContain('Parameter 1');
	});

	it('kembali ke bawah judul bila baris tujuannya terlipat atau tidak ada', () => {
		const rows = [1, 2, 3, 4, 5, 6, 7].map((index) => row(index));
		render(HydrologyMetricCard, {
			props: {
				zone: 'upstream',
				sections: [{ title: 'Hulu', rows }],
				zoneControl: control,
				zoneControlBeforeKey: 'metric_7'
			}
		});

		expect(screen.getByTestId('unit-picker')).toBeInTheDocument();
		expect(precedingLabel()).not.toContain('Parameter');
	});
});

/**
 * Mode satu zona (permintaan tim 9 Nov 2026): baris dibaca per kolom — kiri
 * dari atas ke bawah, lalu kanan. Dulu satu grid yang terisi per baris, jadi
 * urutan 1, 2, 3 tersebar kiri-kanan-kiri dan terbaca acak.
 */
describe('kartu zona selebar halaman', () => {
	it('mengisi kolom kiri lebih dulu, lalu kolom kanan', () => {
		const rows = [1, 2, 3, 4, 5].map((index) => row(index));
		render(HydrologyMetricCard, {
			props: { zone: 'upstream', isWide: true, sections: [{ title: 'Hulu', rows }] }
		});

		const columnOf = (index: number) =>
			document.getElementById(`metric-metric_${index}`)?.parentElement;
		const left = columnOf(1);
		const right = columnOf(4);

		expect(left).not.toBe(right);
		expect([1, 2, 3].map(columnOf)).toEqual([left, left, left]);
		expect([4, 5].map(columnOf)).toEqual([right, right]);
		// Urutan dokumen tetap 1 → 5, sehingga menumpuk dengan benar di layar sempit.
		const order = [...document.querySelectorAll('[id^="metric-metric_"]')].map(
			(element) => element.id
		);
		expect(order).toEqual([1, 2, 3, 4, 5].map((index) => `metric-metric_${index}`));
	});
});
