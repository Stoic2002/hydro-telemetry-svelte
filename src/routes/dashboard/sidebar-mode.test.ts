import { describe, expect, it } from 'vitest';

import {
	SIDEBAR_MODE_STORAGE_KEY,
	isSidebarShortcut,
	readSidebarMode,
	toggleHidden,
	writeSidebarMode
} from './sidebar-mode';

function memoryStorage(initial: Record<string, string> = {}) {
	const data = { ...initial };
	return {
		data,
		getItem: (key: string) => data[key] ?? null,
		setItem: (key: string, value: string) => {
			data[key] = value;
		}
	};
}

function keyEvent(overrides: Partial<KeyboardEvent> & { target?: unknown } = {}) {
	return {
		key: 'b',
		ctrlKey: false,
		metaKey: false,
		shiftKey: false,
		altKey: false,
		target: null,
		...overrides
	} as KeyboardEvent;
}

describe('mode sidebar', () => {
	it('membaca mode tersimpan dan jatuh ke expanded bila tidak dikenal', () => {
		expect(readSidebarMode(memoryStorage({ [SIDEBAR_MODE_STORAGE_KEY]: 'hidden' }))).toBe('hidden');
		expect(readSidebarMode(memoryStorage({ [SIDEBAR_MODE_STORAGE_KEY]: 'collapsed' }))).toBe(
			'collapsed'
		);
		expect(readSidebarMode(memoryStorage({ [SIDEBAR_MODE_STORAGE_KEY]: 'lebar' }))).toBe(
			'expanded'
		);
		expect(readSidebarMode(undefined)).toBe('expanded');
		expect(
			readSidebarMode({
				getItem: () => {
					throw new Error('storage mati');
				}
			})
		).toBe('expanded');
	});

	it('menyimpan mode dan mengabaikan galat storage', () => {
		const storage = memoryStorage();
		writeSidebarMode(storage, 'collapsed');
		expect(storage.data[SIDEBAR_MODE_STORAGE_KEY]).toBe('collapsed');
		expect(() =>
			writeSidebarMode(
				{
					setItem: () => {
						throw new Error('kuota penuh');
					}
				},
				'hidden'
			)
		).not.toThrow();
	});

	it('pintasan Ctrl/⌘+B tanpa Shift/Alt, kecuali saat mengetik di isian', () => {
		expect(isSidebarShortcut(keyEvent({ ctrlKey: true }))).toBe(true);
		expect(isSidebarShortcut(keyEvent({ metaKey: true, key: 'B' }))).toBe(true);
		expect(isSidebarShortcut(keyEvent())).toBe(false);
		expect(isSidebarShortcut(keyEvent({ metaKey: true, shiftKey: true }))).toBe(false);
		expect(isSidebarShortcut(keyEvent({ ctrlKey: true, key: 'k' }))).toBe(false);
		const input = { closest: (selector: string) => (selector.includes('input') ? {} : null) };
		expect(isSidebarShortcut(keyEvent({ ctrlKey: true, target: input as never }))).toBe(false);
	});

	it('pintasan kembali ke mode tampil terakhir', () => {
		expect(toggleHidden('expanded', 'expanded')).toBe('hidden');
		expect(toggleHidden('collapsed', 'collapsed')).toBe('hidden');
		expect(toggleHidden('hidden', 'collapsed')).toBe('collapsed');
	});
});
