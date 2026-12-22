export interface SearchSelectOption {
	value: string;
	label: string;
	/** Baris kecil di bawah label, hanya di menu; ikut dicari. */
	detail?: string;
}

/** Setiap kata harus ada, urutannya bebas: "hilir keruh" menemukan "Kekeruhan Air Hilir". */
export function searchOptions(
	options: readonly SearchSelectOption[],
	query: string
): SearchSelectOption[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return options.filter((option) => {
		const text = `${option.label} ${option.detail ?? ''}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}
