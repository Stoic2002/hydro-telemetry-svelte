import { QueryClient } from '@tanstack/svelte-query';
import { render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pltaRepository } from '../api/repository';
import type { PlantTag } from '../model';
import Harness from './TagTestSheet.test-harness.svelte';

vi.mock('../api/repository', () => ({
	pltaRepository: { testSavedTag: vi.fn() }
}));

const repository = vi.mocked(pltaRepository);

const OPC_TAG: PlantTag = {
	id: 'tag-opc',
	pltaId: '11111111-1111-4111-8111-111111111111',
	parameter: 'active_power',
	station: 'U1',
	protocol: 'opcua',
	address: 'ns=2;s=MRC_TCP.KT01.U1_AI_ACTIVE_POWER',
	httpHeaders: {},
	valuePath: null,
	timestampPath: null,
	scale: 1,
	offset: 0,
	unit: 'MW',
	enabled: true,
	label: 'Beban U1',
	minValid: null,
	maxValid: null,
	panel: null,
	formula: null
};

beforeEach(() => {
	document.body.removeAttribute('style');
	vi.clearAllMocks();
});

describe('Uji sumber tag tersimpan', () => {
	it('menguji sekali saat dibuka lalu menampilkan hasilnya', async () => {
		repository.testSavedTag.mockResolvedValue({
			isSuccess: true,
			protocol: 'opcua',
			rawValue: 42.1,
			value: 42.1,
			quality: 'good',
			sourceTime: null,
			durationMs: 15,
			message: 'OK — nilai terbaca: 42.1',
			details: { httpStatus: null, excerpt: null, list: null, status: 'Good', valueType: 'Float' }
		});
		const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
		render(Harness, { props: { queryClient, tag: OPC_TAG } });

		expect(await screen.findByText('OK — nilai terbaca: 42.1')).toBeInTheDocument();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(repository.testSavedTag).toHaveBeenCalledTimes(1);
		expect(screen.queryByText(/Menguji sumber/)).not.toBeInTheDocument();
	});

	it('menulis waktu sumber sekali, tanpa jam ganda', async () => {
		repository.testSavedTag.mockResolvedValue({
			isSuccess: true,
			protocol: 'opcua',
			rawValue: 42,
			value: 42,
			quality: 'good',
			sourceTime: '2026-12-16T03:46:00Z',
			durationMs: 2,
			message: 'OK — nilai terbaca: 42',
			details: { httpStatus: null, excerpt: null, list: null, status: 'Good', valueType: 'Float' }
		});
		const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
		render(Harness, { props: { queryClient, tag: OPC_TAG } });

		expect(await screen.findByText('16 Des 2026 10:46 WIB')).toBeInTheDocument();
	});
});
