import { describe, expect, it } from 'vitest';
import { placeMarkerLabels } from './marker-label-placement';

describe('nama penanda PLTA (temuan QA T10)', () => {
	it('penanda yang berjauhan: nama di atas', () => {
		const placements = placeMarkerLabels([
			{ id: 'a', x: 100, y: 100, text: 'Garung' },
			{ id: 'b', x: 400, y: 300, text: 'Kedungombo' }
		]);
		expect(placements.get('a')?.side).toBe('top');
		expect(placements.get('b')?.side).toBe('top');
	});

	it('dua penanda sebaris yang namanya akan bertumpuk: nama kedua pindah sisi', () => {
		// 40 px: tidak disebar (> 26 px), tetapi "PB Soedirman" ±72 px lebar.
		const placements = placeMarkerLabels([
			{ id: 'soedirman', x: 200, y: 200, text: 'PB Soedirman' },
			{ id: 'plumbungan', x: 240, y: 200, text: 'Plumbungan' }
		]);
		expect(placements.get('soedirman')?.side).toBe('top');
		expect(placements.get('plumbungan')?.side).not.toBe('top');
	});

	it('nama tidak ditulis di atas titik penanda lain', () => {
		const placements = placeMarkerLabels([
			{ id: 'atas', x: 200, y: 200, text: 'Tulis' },
			{ id: 'bawah', x: 200, y: 216, text: 'Gunung Wugul' }
		]);
		// "Gunung Wugul" di atas titiknya akan menimpa penanda "Tulis".
		expect(placements.get('bawah')?.side).not.toBe('top');
	});

	it('hasilnya tidak bergantung pada urutan daftar', () => {
		const inputs = [
			{ id: 'a', x: 200, y: 200, text: 'PB Soedirman' },
			{ id: 'b', x: 240, y: 200, text: 'Plumbungan' }
		];
		const forward = placeMarkerLabels(inputs);
		const reversed = placeMarkerLabels([...inputs].reverse());
		expect(reversed.get('a')).toEqual(forward.get('a'));
		expect(reversed.get('b')).toEqual(forward.get('b'));
	});

	it('memakai lebar terukur bila ada', () => {
		// Teks pendek, tetapi lebar terukurnya 140 px: harus dianggap bertabrakan.
		const placements = placeMarkerLabels([
			{ id: 'a', x: 200, y: 200, text: 'Siteki', width: 140 },
			{ id: 'b', x: 260, y: 200, text: 'Tulis' }
		]);
		expect(placements.get('a')?.side).toBe('top');
		expect(placements.get('b')?.side).not.toBe('top');
	});

	it('klaster rapat Banjarnegara: tidak ada dua nama yang bertindih', () => {
		// Posisi layar mendekati screenshot review 13 Nov 2026.
		const inputs = [
			{ id: 'siteki', x: 392, y: 208, text: 'Siteki' },
			{ id: 'wugul', x: 440, y: 198, text: 'Gunung Wugul' },
			{ id: 'tulis', x: 465, y: 202, text: 'Tulis' },
			{ id: 'tapen', x: 420, y: 210, text: 'Sita Tapen' },
			{ id: 'plumbungan', x: 390, y: 236, text: 'Plumbungan' },
			{ id: 'soedirman', x: 418, y: 238, text: 'Soedirman' },
			{ id: 'garung', x: 505, y: 186, text: 'Garung' }
		];
		const placements = placeMarkerLabels(inputs);
		const boxes = inputs.map((input) => {
			const placement = placements.get(input.id);
			if (!placement) throw new Error(input.id);
			const width = input.text.length * 6.4;
			const baseline = input.y + placement.y;
			const left =
				placement.anchor === 'middle'
					? input.x - width / 2
					: placement.anchor === 'start'
						? input.x + placement.x
						: input.x + placement.x - width;
			return { id: input.id, left, right: left + width, top: baseline - 10, bottom: baseline + 2 };
		});
		for (const a of boxes) {
			for (const b of boxes) {
				if (a.id >= b.id) continue;
				const overlaps =
					a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
				expect(overlaps, `${a.id} vs ${b.id}`).toBe(false);
			}
		}
	});
});
