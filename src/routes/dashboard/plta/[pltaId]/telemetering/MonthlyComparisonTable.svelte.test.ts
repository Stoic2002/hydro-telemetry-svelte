import { render, screen, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import MonthlyComparisonTable from './MonthlyComparisonTable.svelte';
import type { MonthlyComparison } from './presentation';

/** Review klien 13 Nov 2026: GWh, label pencapaian baru, "Tidak tercapai", kondisi berbingkai. */
const COMPARISON: MonthlyComparison = {
	statusLabels: { achieved: 'Tercapai', notAchieved: 'Tidak tercapai' },
	rows: [
		{
			label: 'Kondisi hidrologi',
			kind: 'condition',
			cells: {
				prediction: { value: 'Normal Kering', source: 'Data bulanan', sourceType: 'api' },
				actual: { value: 'Agak basah', source: 'Data bulanan', sourceType: 'api' }
			}
		},
		{
			label: 'Energi Agustus',
			unit: 'GWh',
			cells: {
				target: { value: '30', source: 'Data bulanan', sourceType: 'input' },
				prediction: { value: '27,7', source: 'Data bulanan', sourceType: 'api' },
				actual: { value: '28', source: 'Data bulanan', sourceType: 'api' }
			},
			achievement: {
				prediction: { value: '92,4', status: 'not-achieved', isAvailable: true }
			}
		}
	]
};

describe('MonthlyComparisonTable', () => {
	it('menulis baris pencapaian terhadap target di kolom Prediksi dengan tanda Tidak tercapai', () => {
		render(MonthlyComparisonTable, { props: { comparison: COMPARISON } });

		const header = screen.getByRole('rowheader', { name: 'Prosentase pencapaian terhadap target' });
		const row = header.closest('tr');
		if (!row) throw new Error('baris pencapaian tidak ditemukan');
		const cells = within(row).getAllByRole('cell');

		// Kolom Target tanpa padanan digabung ke nama baris (14 Des 2026).
		expect(header).toHaveAttribute('colspan', '2');
		expect(cells).toHaveLength(2);
		expect(cells[0]).toHaveTextContent('92,4');
		expect(cells[0]).toHaveTextContent('Tidak tercapai');
		expect(cells[1]).toHaveTextContent(/^Tidak berlaku$/);
		expect(row).not.toHaveTextContent('—');
		expect(screen.queryByText(/Belum tercapai/)).not.toBeInTheDocument();
	});

	it('menulis realisasi ÷ target di kolom Realisasi tanpa tanda tercapai', () => {
		const [condition, energy] = COMPARISON.rows;
		render(MonthlyComparisonTable, {
			props: {
				comparison: {
					...COMPARISON,
					rows: [
						condition,
						{
							...energy,
							achievement: {
								...energy.achievement,
								actual: { value: '93,3', status: null, isAvailable: true }
							}
						}
					]
				}
			}
		});

		const header = screen.getByRole('rowheader', { name: 'Prosentase pencapaian terhadap target' });
		const cells = within(header.closest('tr') as HTMLElement).getAllByRole('cell');

		expect(cells[1]).toHaveTextContent('93,3%');
		expect(within(cells[1]).queryByText(/tercapai/i)).not.toBeInTheDocument();
	});

	it('memberi bingkai hanya pada kelas kondisi hidrologi yang dikenal', () => {
		render(MonthlyComparisonTable, { props: { comparison: COMPARISON } });

		expect(screen.getByText('Normal Kering')).toHaveClass('border-status-warning-strong');
		expect(screen.getByText('Agak basah')).not.toHaveClass('border-2');
	});

	it('menulis teks kesimpulan dari label_status server', () => {
		render(MonthlyComparisonTable, {
			props: {
				comparison: {
					...COMPARISON,
					statusLabels: { achieved: 'Tercapai', notAchieved: 'Belum memenuhi target' }
				}
			}
		});

		expect(screen.getByText('Belum memenuhi target')).toBeInTheDocument();
		expect(screen.queryByText('Tidak tercapai')).not.toBeInTheDocument();
	});

	it('menulis satuan energi GWh', () => {
		render(MonthlyComparisonTable, { props: { comparison: COMPARISON } });

		expect(screen.getByRole('rowheader', { name: /Energi Agustus/ })).toHaveTextContent('GWh');
	});
});
