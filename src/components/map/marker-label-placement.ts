/**
 * Penempatan nama PLTA di peta (temuan QA T10).
 *
 * Penanda yang berjarak lebih dari `MARKER_MIN_DISTANCE` tidak disebar, tetapi
 * namanya — lebar 60–90 px — tetap bisa saling tindih bila selalu ditulis di
 * atas penanda (PB Soedirman tertimpa Plumbungan, Gunung Wugul tertimpa
 * Tulis). Di sini setiap nama mencoba atas, bawah, kanan, kiri, lalu empat
 * sudut diagonal, dan mengambil posisi pertama yang tidak menabrak nama lain
 * maupun titik penanda lain. Bila semua posisi tabrakan, dipilih yang
 * tumpang-tindihnya terkecil.
 *
 * Review klien 13 Nov 2026 masih menemukan nama bertempelan di klaster
 * Banjarnegara. Sejak itu: lebar nama diukur sungguhan oleh pemanggil
 * (`width`; perkiraan per huruf meleset untuk nama berhuruf lebar), ada jarak
 * aman antarnama, dan sesudah penempatan pertama tiap nama ditinjau ulang
 * beberapa putaran — nama yang dipasang lebih dulu bisa pindah bila ia
 * menghalangi nama sesudahnya.
 *
 * Murni dan berbasis piksel layar, jadi dihitung ulang saat peta berubah
 * ukuran, dan dapat diuji tanpa merender peta.
 */

export type LabelSide =
	'top' | 'bottom' | 'right' | 'left' | 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface LabelInput {
	id: string;
	x: number;
	y: number;
	text: string;
	/** Lebar teks terukur dalam piksel layar; tanpa ini dipakai perkiraan per huruf. */
	width?: number;
}

export interface LabelPlacement {
	side: LabelSide;
	/** Atribut `<text>` relatif terhadap titik penanda. */
	x: number;
	y: number;
	anchor: 'start' | 'middle' | 'end';
}

interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** Perkiraan lebar karakter IBM Plex Sans semibold 10,5 px, bila lebar terukur tidak ada. */
const CHAR_WIDTH = 6.4;
/** Jarak aman antarnama, supaya dua nama tidak menempel walau tidak bertindih. */
const PADDING = 3;
/** Putaran peninjauan ulang sesudah penempatan pertama. */
const REFINE_PASSES = 4;
const LABEL_HEIGHT = 12;
/** Jarak tepi teks ke pusat penanda. */
const GAP = 12;
/** Radius titik penanda (lingkaran luar 12 px) yang tidak boleh tertutup nama lain. */
const MARKER_RADIUS = 7;

const SIDES: readonly LabelSide[] = [
	'top',
	'bottom',
	'right',
	'left',
	'top-right',
	'top-left',
	'bottom-right',
	'bottom-left'
];
/** Jarak horizontal dan vertikal posisi diagonal dari pusat penanda. */
const DIAGONAL_X = 7;
const DIAGONAL_Y = 9;

function placementFor(side: LabelSide): LabelPlacement {
	switch (side) {
		case 'top':
			return { side, x: 0, y: -GAP - 4, anchor: 'middle' };
		case 'bottom':
			return { side, x: 0, y: GAP + LABEL_HEIGHT - 2, anchor: 'middle' };
		case 'right':
			return { side, x: GAP, y: 4, anchor: 'start' };
		case 'left':
			return { side, x: -GAP, y: 4, anchor: 'end' };
		case 'top-right':
			return { side, x: DIAGONAL_X, y: -DIAGONAL_Y, anchor: 'start' };
		case 'top-left':
			return { side, x: -DIAGONAL_X, y: -DIAGONAL_Y, anchor: 'end' };
		case 'bottom-right':
			return { side, x: DIAGONAL_X, y: DIAGONAL_Y + LABEL_HEIGHT - 2, anchor: 'start' };
		case 'bottom-left':
			return { side, x: -DIAGONAL_X, y: DIAGONAL_Y + LABEL_HEIGHT - 2, anchor: 'end' };
	}
}

function boxFor(input: LabelInput, placement: LabelPlacement): Box {
	const width = input.width ?? input.text.length * CHAR_WIDTH;
	const baseline = input.y + placement.y;
	const top = baseline - LABEL_HEIGHT + 2;
	const left =
		placement.anchor === 'middle'
			? input.x - width / 2
			: placement.anchor === 'start'
				? input.x + placement.x
				: input.x + placement.x - width;
	return {
		left: left - PADDING,
		top: top - PADDING,
		right: left + width + PADDING,
		bottom: top + LABEL_HEIGHT + PADDING
	};
}

function overlapArea(a: Box, b: Box): number {
	const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
	const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
	return width > 0 && height > 0 ? width * height : 0;
}

export function placeMarkerLabels(inputs: readonly LabelInput[]): Map<string, LabelPlacement> {
	const markerBoxes = inputs.map((input) => ({
		id: input.id,
		box: {
			left: input.x - MARKER_RADIUS,
			top: input.y - MARKER_RADIUS,
			right: input.x + MARKER_RADIUS,
			bottom: input.y + MARKER_RADIUS
		}
	}));

	// Dari atas ke bawah layar: nama di utara memilih lebih dulu, sehingga
	// hasilnya stabil dan tidak bergantung pada urutan daftar PLTA.
	const ordered = [...inputs].sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));
	const chosen = new Map<string, { placement: LabelPlacement; box: Box }>();

	/** Tumpang-tindih kotak nama dengan nama lain yang sudah dipasang dan titik penanda lain. */
	function costOf(id: string, box: Box): number {
		let cost = 0;
		for (const [otherId, other] of chosen) {
			if (otherId !== id) cost += overlapArea(box, other.box);
		}
		for (const marker of markerBoxes) {
			if (marker.id !== id) cost += overlapArea(box, marker.box);
		}
		return cost;
	}

	/** Posisi termurah untuk satu nama terhadap nama lain yang sudah dipasang. */
	function bestFor(input: LabelInput) {
		let best: { placement: LabelPlacement; box: Box; cost: number } | null = null;
		for (const side of SIDES) {
			const placement = placementFor(side);
			const box = boxFor(input, placement);
			const cost = costOf(input.id, box);
			// Urutan `SIDES` = urutan kesukaan: atas lebih dulu, diagonal terakhir.
			if (!best || cost < best.cost) best = { placement, box, cost };
			if (cost === 0) break;
		}
		return best;
	}

	for (const input of ordered) {
		const best = bestFor(input);
		if (best) chosen.set(input.id, best);
	}

	// Peninjauan ulang: penempatan rakus pertama bisa memojokkan nama yang
	// datang belakangan. Tiap nama memilih ulang terhadap seluruh nama lain.
	for (let pass = 0; pass < REFINE_PASSES; pass += 1) {
		let changed = false;
		for (const input of ordered) {
			const current = chosen.get(input.id);
			const best = bestFor(input);
			// Hanya pindah bila benar-benar lebih baik, supaya tidak berayun.
			if (current && best && best.cost < costOf(input.id, current.box)) {
				chosen.set(input.id, best);
				changed = true;
			}
		}
		if (!changed) break;
	}

	const result = new Map<string, LabelPlacement>();
	for (const input of inputs) {
		const entry = chosen.get(input.id);
		if (entry) result.set(input.id, entry.placement);
	}
	return result;
}
