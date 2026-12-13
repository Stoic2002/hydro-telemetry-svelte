import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../../api/http';
import { httpUsersRepository } from './http-users-repository';

vi.mock('../../../api/http', async (importOriginal) => ({
	...(await importOriginal<typeof import('../../../api/http')>()),
	apiRequest: vi.fn()
}));

const apiRequestMock = vi.mocked(apiRequest);

beforeEach(() => {
	apiRequestMock.mockReset();
	apiRequestMock.mockResolvedValue(undefined);
});

describe('cabut sesi user', () => {
	it('memanggil revoke-sessions untuk user itu', async () => {
		await httpUsersRepository.revokeSessions('11111111-1111-4111-8111-111111111111');

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/users/11111111-1111-4111-8111-111111111111/revoke-sessions');
		expect(options?.method).toBe('POST');
	});
});

describe('reset password user lain', () => {
	it('mengirim password baru ke endpoint user itu tanpa password lama', async () => {
		await httpUsersRepository.resetPassword('11111111-1111-4111-8111-111111111111', 'rahasia-baru');

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/users/11111111-1111-4111-8111-111111111111/password');
		expect(options?.method).toBe('POST');
		expect(options?.json).toEqual({ new_password: 'rahasia-baru' });
	});
});

describe('daftar user', () => {
	/**
	 * Format email hanya diperiksa di form. Satu email lama yang lolos di server
	 * tetapi tidak lolos pemeriksaan FE dulu menggagalkan seluruh daftar.
	 */
	it('tetap memuat user yang email tersimpannya tidak berformat baku', async () => {
		apiRequestMock.mockResolvedValue({
			items: [
				{
					username: 'operator',
					email: 'operator@pltamrica',
					full_name: null,
					role: 'operator',
					is_active: true,
					id: '11111111-1111-4111-8111-111111111111',
					created_at: '2026-12-01T00:00:00Z'
				}
			],
			total: 1,
			page: 1,
			limit: 10,
			pages: 1
		});

		const page = await httpUsersRepository.list({ page: 1, limit: 10 });

		expect(page.items[0].email).toBe('operator@pltamrica');
	});
});
