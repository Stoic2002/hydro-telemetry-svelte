import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import GuideScreen from './GuideScreen.svelte';
import GuideWalkthrough from './GuideWalkthrough.svelte';
import { GUIDE_CHAPTERS, illustratedGuideTasks } from './guide';

/**
 * Nomor di gambar harus sama dengan nomor langkah di sampingnya. Menambah atau
 * menghapus satu langkah tanpa mengubah gambarnya membuat operator mencari nomor
 * yang tidak ada.
 */
const steps = illustratedGuideTasks(GUIDE_CHAPTERS).flatMap(({ block }) =>
	(block.steps ?? []).map((_, index) => ({ id: block.screen!, step: index + 1 }))
);

/** jsdom tidak menghitung tata letak, jadi letak elemennya ditulis di sini. */
function placeAt(node: Element, [x, y, width, height]: number[]) {
	node.getBoundingClientRect = () => new DOMRect(x, y, width, height);
}

describe('gambar layar panduan', () => {
	it.each(steps)('$id menyorot satu elemen di langkah $step', ({ id, step }) => {
		const { container } = render(GuideScreen, { props: { id, step } });
		const active = container.querySelectorAll('[data-active="true"]');

		expect(active).toHaveLength(1);
		expect(active[0]).toHaveAttribute('data-guide-step', String(step));
		// Kontrol contoh tidak boleh bisa ditekan atau difokus.
		expect(active[0].closest('[inert]')).not.toBeNull();
	});

	it('tidak memakai gambar yang sama untuk dua tugas', () => {
		const ids = illustratedGuideTasks(GUIDE_CHAPTERS).map(({ block }) => block.screen);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('memindahkan sorotan lewat Lanjut, Kembali, dan daftar langkah', async () => {
		const { container } = render(GuideWalkthrough, {
			props: { screen: 'report-create', steps: ['Satu', 'Dua', 'Tiga', 'Empat'] }
		});
		const activeStep = () =>
			container.querySelector('[data-active="true"]')?.getAttribute('data-guide-step');
		const back = screen.getByRole('button', { name: 'Kembali' });

		expect(activeStep()).toBe('1');
		expect(back).toBeDisabled();

		await fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
		expect(activeStep()).toBe('2');

		await fireEvent.click(screen.getByRole('button', { name: /Empat/ }));
		expect(activeStep()).toBe('4');
		expect(screen.getByRole('button', { name: 'Lanjut' })).toBeDisabled();

		await fireEvent.click(back);
		expect(activeStep()).toBe('3');
	});

	it('memindahkan sorotan saat nomor di gambar diklik', async () => {
		const { container } = render(GuideWalkthrough, {
			props: { screen: 'report-create', steps: ['Satu', 'Dua', 'Tiga', 'Empat'] }
		});
		const activeStep = () =>
			container.querySelector('[data-active="true"]')?.getAttribute('data-guide-step');
		await fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));

		placeAt(container.querySelector('[data-guide-layer]')!, [300, 0, 400, 500]);
		placeAt(container.querySelector('[data-guide-step="1"]')!, [250, 20, 120, 40]);
		placeAt(container.querySelector('[data-guide-step="3"]')!, [320, 100, 300, 80]);
		const picture = container.querySelector('[inert]')!.parentElement!;

		await fireEvent.click(picture, { clientX: 400, clientY: 120 });
		expect(activeStep()).toBe('3');

		// Nomor 1 tertutup panel di titik ini, jadi tidak ikut terpilih.
		await fireEvent.click(picture, { clientX: 350, clientY: 30 });
		expect(activeStep()).toBe('3');

		await fireEvent.click(picture, { clientX: 260, clientY: 30 });
		expect(activeStep()).toBe('1');
	});
});
