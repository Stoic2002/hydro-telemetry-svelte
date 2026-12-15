import { render, screen, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { DEFAULT_STATUS_LABELS, type OverviewPlantAchievement } from '$features/hydrology';
import FleetPlantStatus from './FleetPlantStatus.svelte';

/** Yang dikunci: nama PLTA per status tampil terbuka dan menuju Hidrologi Bulanan bulannya. */

function plant(name: string, percent: number | null, period = '2026-09'): OverviewPlantAchievement {
	return {
		pltaId: `id-${name}`,
		code: `PLTA-${name.toUpperCase()}`,
		name,
		period,
		percent,
		value: percent === null ? null : percent / 10,
		target: 10
	};
}

describe('daftar PLTA per status di Overview', () => {
	it('memisahkan tercapai, tidak tercapai, dan belum dinilai', () => {
		render(FleetPlantStatus, {
			props: {
				prediction: {
					achieved: [plant('Garung', 104.9)],
					notAchieved: [plant('Ketenger', 87.5)],
					unassessed: [plant('Tapen', null)]
				},
				actual: { achieved: [], notAchieved: [], unassessed: [plant('Garung', null)] },
				through: 'September 2026',
				labels: DEFAULT_STATUS_LABELS
			}
		});

		const ketenger = screen.getByRole('link', { name: 'Ketenger' });
		expect(ketenger).toHaveAttribute(
			'href',
			'/dashboard/plta/id-Ketenger/telemetering/bulanan?tahun=2026&bulan=9'
		);
		expect(within(ketenger.closest('li')!).getByText('87,5%')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Garung' })).toBeInTheDocument();
		expect(screen.getAllByText('Belum dinilai · 1 PLTA').length).toBeGreaterThan(0);
		expect(screen.getAllByText('Tapen').length).toBeGreaterThan(0);
		expect(screen.getByText('Belum ada PLTA yang bisa dinilai.')).toBeInTheDocument();
	});
});
