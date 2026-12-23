import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => ({ role: 'Viewer', params: {} as Record<string, string> }));

vi.mock('$features/auth', async () => ({
	...(await import('../../../features/auth/permissions')),
	authStore: {
		get user() {
			return { id: 'u', name: 'Uji', username: 'uji', email: 'uji@contoh.id', role: session.role };
		}
	}
}));
vi.mock('$app/state', () => ({
	page: {
		get params() {
			return session.params;
		}
	}
}));

const GuideHome = (await import('./+page.svelte')).default;
const GuideTaskPage = (await import('./[bab]/[tugas]/+page.svelte')).default;

function openTask(bab: string, tugas: string) {
	session.params = { bab, tugas };
	return render(GuideTaskPage);
}

describe('halaman depan Panduan', () => {
	beforeEach(() => (session.role = 'Viewer'));

	it('menawarkan tugas sesuai peran, dan menjawab pertanyaan umum di tempat', () => {
		render(GuideHome);

		expect(screen.queryByRole('link', { name: /Mengisi data harian/ })).toBeNull();
		expect(screen.getAllByRole('link', { name: /Mengunduh laporan/ })[0]).toHaveAttribute(
			'href',
			'/dashboard/panduan/laporan/mengunduh-laporan'
		);
		expect(screen.queryByRole('link', { name: 'Lupa password' })).toBeNull();
		expect(screen.getByText('Lupa password')).toBeInTheDocument();
	});

	it('menampilkan tugas pengisian data untuk Operator', () => {
		session.role = 'Operator PLTA';
		render(GuideHome);

		expect(screen.getAllByRole('link', { name: /Mengisi data harian/ })).toHaveLength(2);
	});
});

describe('halaman tugas Panduan', () => {
	beforeEach(() => (session.role = 'Operator PLTA'));

	it('membuka gambar layar dan tautan ke halaman yang dibahas', () => {
		const { container } = openTask('telemetering', 'mengisi-data-harian');

		expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mengisi data harian');
		expect(container.querySelector('[data-active="true"]')).not.toBeNull();
		expect(screen.getByRole('link', { name: /Buka Hidrologi Harian/ })).toHaveAttribute(
			'href',
			'/dashboard/telemetering/harian'
		);
	});

	it('menampilkan bacaan tanpa langkah sebagai catatan saja', () => {
		const { container } = openTask('forecasting', 'membaca-grafik');

		expect(container.querySelector('[data-guide-step]')).toBeNull();
		expect(screen.getByText('Prediksi P50', { exact: false })).toBeInTheDocument();
	});

	it('menyorot istilah yang dipilih di penampang PLTA', async () => {
		const { container } = openTask('telemetering', 'mengenal-istilah-tma-mol-dan-head');
		const active = () =>
			[...container.querySelectorAll('[data-term][data-active="true"]')].map((node) =>
				node.getAttribute('data-term')
			);

		expect(container.querySelectorAll('[data-term]')).toHaveLength(8);
		expect(active()).toEqual(['inflow']);

		await fireEvent.click(screen.getByRole('button', { name: /Selisih TMA Waduk/ }));
		expect(active()).toEqual(['head']);
	});

	it('menjelaskan alamat yang tidak tersedia untuk peran itu', () => {
		session.role = 'Viewer';
		openTask('telemetering', 'mengisi-data-harian');

		expect(screen.getByText('Panduan ini tidak ditemukan')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Buka Panduan' })).toBeInTheDocument();
	});
});
