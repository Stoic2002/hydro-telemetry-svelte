import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import SearchSelect from './SearchSelect.svelte';

// Menu melayang bits-ui lambat di jsdom (lihat `hookTimeout` di vite.config.ts),
// jadi satu alur saja di sini; aturan pencariannya diuji di `search-options.test.ts`.
it('mengetik lalu Enter memilih hasil teratas', { timeout: 30_000 }, async () => {
	const onValueChange = vi.fn();
	render(SearchSelect, {
		props: {
			options: [
				{ value: 'target_tma', label: 'Target TMA' },
				{ value: 'turbidity_hilir', label: 'Metrik A', detail: 'Kekeruhan Air Hilir' }
			],
			value: 'target_tma',
			onValueChange,
			ariaLabel: 'Grafik tren',
			searchPlaceholder: 'Cari grafik atau metrik',
			emptyText: 'Tidak ada yang cocok.'
		}
	});

	await fireEvent.click(screen.getByLabelText('Grafik tren: Target TMA'));
	const input = await screen.findByLabelText('Cari grafik atau metrik');
	await fireEvent.input(input, { target: { value: 'zzz' } });
	expect(await screen.findByText('Tidak ada yang cocok.')).toBeInTheDocument();

	await fireEvent.input(input, { target: { value: 'keruh' } });
	await screen.findByText('Kekeruhan Air Hilir');
	await fireEvent.keyDown(input, { key: 'Enter' });

	expect(onValueChange).toHaveBeenCalledExactlyOnceWith('turbidity_hilir');
});
