import { TAG_PANEL_OPTIONS, TAG_PROTOCOL_OPTIONS } from './tag-form';

/**
 * Riwayat konfigurasi tag (`GET /audit/uploads?jenis=tag`, Swagger 10 Des 2026).
 * `rincian.sebelum`/`sesudah` memakai nama bidang Swagger (`TagMappingRead`);
 * `ubah` hanya memuat bidang yang berubah, `buat` seluruh konfigurasinya.
 */
const TAG_FIELD_LABELS: Record<string, string> = {
	label: 'Nama tampilan',
	protocol: 'Protokol',
	address: 'Alamat',
	http_headers: 'Header HTTP',
	value_path: 'Jalur nilai',
	timestamp_path: 'Jalur waktu',
	scale: 'Skala',
	offset: 'Offset',
	unit: 'Satuan',
	min_valid: 'Batas bawah',
	max_valid: 'Batas atas',
	enabled: 'Status',
	panel: 'Panel',
	rumus: 'Rumus',
	sumber_cadangan: 'Meter cadangan'
};

/** Bidang yang mewakili tag baru; sisanya bawaan yang jarang diubah. */
const CREATED_SUMMARY_FIELDS = ['protocol', 'address', 'unit', 'enabled'];

export interface TagChangeLine {
	key: string;
	label: string;
	/** `null` = bidang baru (aksi `buat`), tampil tanpa nilai lama. */
	before: string | null;
	after: string;
}

export function formatTagFieldValue(key: string, value: unknown): string {
	if (value === null || value === undefined || value === '') return '—';
	if (key === 'enabled') return value ? 'Aktif' : 'Nonaktif';
	if (key === 'protocol') {
		return TAG_PROTOCOL_OPTIONS.find((option) => option.value === value)?.label ?? String(value);
	}
	if (key === 'panel') {
		return TAG_PANEL_OPTIONS.find((option) => option.value === value)?.label ?? String(value);
	}
	if (key === 'rumus' && typeof value === 'object') {
		const expression = Reflect.get(value, 'ekspresi');
		return typeof expression === 'string' ? expression : 'Rumus kustom';
	}
	if (key === 'http_headers' && typeof value === 'object') {
		const names = Object.keys(value);
		return names.length > 0 ? names.join(', ') : '—';
	}
	// Bidang berisi objek (mis. `sumber_cadangan`): alamatnya yang berarti.
	if (typeof value === 'object') {
		const address = Reflect.get(value, 'address');
		return typeof address === 'string' && address !== '' ? address : JSON.stringify(value);
	}
	if (typeof value === 'number') return value.toLocaleString('id-ID', { maximumFractionDigits: 6 });
	return String(value);
}

function record(value: unknown): Record<string, unknown> | null {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

export function tagChangeLines(
	action: string,
	details: Record<string, unknown> | null
): TagChangeLine[] {
	const before = record(details?.sebelum);
	const after = record(details?.sesudah);

	if (action === 'buat' && after) {
		return CREATED_SUMMARY_FIELDS.filter((key) => key in after).map((key) => ({
			key,
			label: TAG_FIELD_LABELS[key] ?? key,
			before: null,
			after: formatTagFieldValue(key, after[key])
		}));
	}
	if (!after) return [];

	return Object.keys(after).map((key) => ({
		key,
		label: TAG_FIELD_LABELS[key] ?? key,
		before: formatTagFieldValue(key, before?.[key]),
		after: formatTagFieldValue(key, after[key])
	}));
}
