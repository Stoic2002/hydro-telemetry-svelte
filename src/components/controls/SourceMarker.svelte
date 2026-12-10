<script lang="ts" module>
	export type SourceMarkerType = 'api' | 'formula' | 'input' | 'constant-input' | 'unavailable';

	/**
	 * Klasifikasi sumber di panel harian (13 Okt 2026). "Konstanta" polos dan
	 * "Belum tersedia" dihapus: setiap konstanta di panel harian diisi operator,
	 * dan baris tanpa nilai tetap memakai penanda sumbernya. `unavailable` hanya
	 * tersisa sebagai tipe sel tabel bulanan yang belum terisi — penandanya
	 * sendiri tidak lagi digambar di sana (terbaca sebagai minus di depan N/A).
	 */
	export const DAILY_SOURCE_TYPES: SourceMarkerType[] = [
		'api',
		'formula',
		'input',
		'constant-input'
	];

	/**
	 * Penanda sumber data memakai dua kode sekaligus: bentuk (terbaca tanpa warna)
	 * dan warna. Ditempel setelah label parameter, tidak pernah menyentuh angkanya.
	 */
	export const SHAPE_CLASSES: Record<SourceMarkerType, string> = {
		api: 'size-[7px] rounded-full bg-brand-primary-strong',
		formula: 'size-[7px] rounded-full border-[1.5px] border-source-formula',
		input: 'size-[7px] bg-source-input',
		// Dua kode dibaca terpisah: bentuk belah ketupat berarti konstanta, warna
		// amber berarti nilainya diisi operator.
		'constant-input': 'size-[7px] rotate-45 bg-source-input',
		unavailable: 'h-[1.5px] w-[7px] bg-text-placeholder'
	};

	export const LABEL_CLASSES: Record<SourceMarkerType, string> = {
		api: 'text-brand-primary-pressed',
		formula: 'text-source-formula-text',
		input: 'text-source-input-text',
		'constant-input': 'text-source-input-text',
		unavailable: 'text-text-muted'
	};

	export const SOURCE_MARKER_LABEL: Record<SourceMarkerType, string> = {
		api: 'Realtime',
		formula: 'Formulasi',
		input: 'Input',
		'constant-input': 'Konstanta (input)',
		unavailable: 'Belum tersedia'
	};
</script>

<script lang="ts">
	let { type, class: className = '' }: { type: SourceMarkerType; class?: string } = $props();
</script>

<span aria-hidden="true" class={`shrink-0 ${SHAPE_CLASSES[type]} ${className}`}></span>
