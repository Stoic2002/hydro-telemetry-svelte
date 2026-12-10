<script lang="ts">
	import IconDownload from '~icons/ph/download-simple';
	import IconWarning from '~icons/ph/warning';

	import FileDropzone from '$components/controls/FileDropzone.svelte';
	import Select from '$components/controls/Select.svelte';
	import SelectedFile from '$components/controls/SelectedFile.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import UploadHistoryPanel from '$features/audit/components/UploadHistoryPanel.svelte';
	import { getPlantDisplayName, type Plant } from '$features/plta';
	import {
		createDownloadElevationTemplateMutation,
		createElevationCurvesQuery,
		createUploadElevationExcelMutation
	} from '$features/uploads';
	import { downloadBlob } from '$shared/lib/download';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import ElevationCurveList from './ElevationCurveList.svelte';
	import ElevationStatusTable from './ElevationStatusTable.svelte';
	import { publishedCurveForYear } from './model';

	const MAX_FILE_SIZE = 5 * 1024 * 1024;
	const CURRENT_YEAR = new Date().getFullYear();
	const YEAR_OPTIONS = Array.from(
		{ length: CURRENT_YEAR - 1988 },
		(_, index) => CURRENT_YEAR + 1 - index
	).map((value) => ({ value: String(value), label: String(value) }));

	interface Props {
		/** PLTA yang kurvanya diunggah. Dipilih di halaman dan disimpan di URL. */
		plant: Plant;
		plants: Plant[];
		onPlantChange: (pltaId: string) => void;
	}

	/**
	 * Unggah dan kelola kurva elevasi–volume (EVA). Satu-satunya tab Upload yang ter-scope
	 * satu PLTA: Excel bulanan dan prakiraan hujan berlaku untuk seluruh PLTA,
	 * sedangkan kurva EVA milik satu waduk. Karena itu pemilih PLTA tinggal di
	 * dalam panel ini, bukan di header halaman — cakupannya tidak ikut terbaca
	 * berlaku untuk tab lain.
	 *
	 * Di atas: kesiapan kurva seluruh PLTA (memilih baris = berpindah PLTA). Di
	 * kolom kiri, di bawah kotak unggah: kurva PLTA terpilih dengan Publish,
	 * Jadikan draft, dan Hapus — kurva draft tidak dipakai perhitungan apa pun,
	 * jadi tanpa langkah publish unggahan tidak berpengaruh. "Berlaku" dinilai
	 * untuk tahun berjalan.
	 */
	let { plant, plants, onPlantChange }: Props = $props();

	const pltaId = $derived(plant.id);
	const displayName = $derived(getPlantDisplayName(plant));
	const plantOptions = $derived(
		plants.map((item) => ({
			value: item.id,
			label: `${getPlantDisplayName(item)} · ${item.code}${item.isActive ? '' : ' (Tidak aktif)'}`
		}))
	);
	const elevationMutation = createUploadElevationExcelMutation();
	const templateMutation = createDownloadElevationTemplateMutation();

	let selectedFile = $state<File | null>(null);
	let selectionError = $state<string | null>(null);
	/** Galat server untuk berkas terpilih; kartunya merah, bukan tetap hijau (QA T18). */
	let rejection = $state<string | null>(null);
	let year = $state(String(CURRENT_YEAR));
	let publish = $state(false);

	const isUploading = $derived(elevationMutation.isPending);

	/**
	 * Kunci query sama dengan `ElevationCurveList`, jadi daftar kurvanya tidak
	 * diminta dua kali. Unggah ulang tahun yang sudah published tanpa Publish
	 * mengembalikannya ke draft (Swagger 10 Des 2026; dulu status lama
	 * dipertahankan) — operator diperingatkan sebelum menekan Unggah.
	 */
	const curvesQuery = createElevationCurvesQuery(
		() => pltaId,
		() => CURRENT_YEAR
	);
	const publishedCurve = $derived(publishedCurveForYear(curvesQuery.data, pltaId, Number(year)));
	const revertsToDraft = $derived(publishedCurve !== null && !publish);

	/**
	 * Berkas yang sudah dipilih milik PLTA sebelumnya. Tanpa ini, operator yang
	 * berganti PLTA setelah memilih berkas akan mengunggahnya ke PLTA yang salah.
	 */
	let lastPltaId: string | undefined = undefined;
	$effect(() => {
		if (lastPltaId !== undefined && lastPltaId !== pltaId) clearSelection();
		lastPltaId = pltaId;
	});

	/**
	 * Berkas Excel tidak diparsing di browser — ini keputusan tim. Yang diperiksa
	 * di sini hanya hal yang pasti ditolak backend, supaya operator tidak menunggu
	 * unggahan yang sudah pasti gagal.
	 */
	function validateWorkbook(file: File): string | null {
		if (!file.name.toLowerCase().endsWith('.xlsx')) {
			return 'File harus menggunakan format .xlsx.';
		}
		if (file.size > MAX_FILE_SIZE) {
			return 'Ukuran file melebihi batas backend 5 MB.';
		}
		return null;
	}

	/**
	 * Template diambil dari server, bukan berkas statis: isinya sudah dipra-isi
	 * titik kurva yang tersimpan untuk PLTA dan tahun yang dipilih, sehingga
	 * operator mengoreksi alih-alih mengetik ulang seluruh kurva.
	 */
	async function downloadTemplate() {
		try {
			const blob = await templateMutation.mutateAsync({ pltaId, year: Number(year) });
			downloadBlob(blob, `template-eva-${displayName.toLowerCase()}-${year}.xlsx`);
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: errorMessage(error) });
		}
	}

	function errorMessage(error: unknown): string {
		if (error instanceof Error && error.message.trim()) return error.message;
		return 'Terjadi kesalahan saat mengunggah file Excel.';
	}

	function selectFile(file: File) {
		selectedFile = file;
		selectionError = validateWorkbook(file);
		rejection = null;
	}

	function clearSelection() {
		selectedFile = null;
		selectionError = null;
		rejection = null;
	}

	async function uploadElevation() {
		if (!selectedFile || selectionError) return;
		const replacedPublished = publishedCurve !== null;

		try {
			const result = await elevationMutation.mutateAsync({
				pltaId,
				year: Number(year),
				file: selectedFile,
				publish
			});
			notificationStore.addToast({
				type: 'success',
				message:
					result.status === 'published'
						? `${result.points.length} titik kurva ${year} ${displayName} tersimpan dan di-publish.`
						: replacedPublished
							? `${result.points.length} titik kurva ${year} ${displayName} tersimpan. Kurva ini kembali menjadi draft dan tidak dipakai perhitungan sampai di-publish lagi.`
							: `${result.points.length} titik kurva ${year} ${displayName} tersimpan sebagai draft. Publish di daftar kurva agar dipakai perhitungan.`
			});
			clearSelection();
		} catch (error) {
			rejection = errorMessage(error);
			notificationStore.addToast({ type: 'error', message: rejection });
		}
	}
</script>

<div class="flex flex-col gap-6">
	<ElevationStatusTable
		year={CURRENT_YEAR}
		selectedPltaId={pltaId}
		onSelect={(id) => {
			if (id !== pltaId && !isUploading) onPlantChange(id);
		}}
	/>

	<section class="w-full border-t border-border-subtle pt-6">
		<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_268px]">
			<div class="flex flex-col gap-5">
				{#if !selectedFile}
					<FileDropzone
						accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
						title="Tarik file Excel ke area ini"
						hint=".xlsx · maksimum 5 MB"
						onSelect={selectFile}
					/>
				{:else}
					<div class="flex min-h-[190px] flex-col">
						<div>
							<SelectedFile
								file={selectedFile}
								error={selectionError ?? rejection}
								detail={`Tahun ${year}`}
								disabled={isUploading}
								onClear={clearSelection}
							/>
						</div>

						<button
							type="button"
							onclick={() => void uploadElevation()}
							disabled={Boolean(selectionError) || isUploading}
							class="btn btn-primary mt-2.5 h-10 w-full"
						>
							{isUploading ? 'Sedang mengunggah…' : 'Unggah ke Server'}
						</button>

						{#if selectionError}
							<div class="mt-3 flex items-start gap-2">
								<IconWarning class="mt-0.5 size-4 shrink-0 text-status-danger-strong" />
								<p class="text-xs leading-relaxed text-status-danger-strong">
									{selectionError}
									<button
										type="button"
										onclick={clearSelection}
										class="cursor-pointer font-medium text-brand-primary-strong hover:text-brand-primary-pressed"
									>
										Pilih file lain
									</button>
								</p>
							</div>
						{/if}
					</div>
				{/if}

				<ElevationCurveList {pltaId} plantName={displayName} year={CURRENT_YEAR} />

				<!--
					Riwayat dirender di dasar kolom KIRI, bukan setelah grid. Tinggi grid
					ditentukan kartu pengaturan di kanan yang jauh lebih panjang, jadi apa
					pun yang ditaruh setelah grid akan terdorong jauh di bawah kotak
					unggahnya.
				-->
				<UploadHistoryPanel
					title="Riwayat sesi"
					description="Unggahan kurva elevasi untuk PLTA ini, terbaru lebih dulu."
					kind="elevation_curve"
					{pltaId}
					emptyDescription="Unggahan kurva elevasi akan tercatat di sini setelah server menerimanya."
				/>
			</div>

			<aside class="flex flex-col gap-3.5 rounded-xl bg-surface-overlay p-4">
				<Select
					label="PLTA"
					value={pltaId}
					disabled={isUploading}
					onValueChange={(value) => {
						if (value && value !== pltaId) onPlantChange(value);
					}}
					options={plantOptions}
				/>
				<Select
					label="Tahun data"
					bind:value={year}
					disabled={isUploading}
					options={YEAR_OPTIONS}
				/>

				<!-- Sakelar, bukan checkbox: aturan komponen untuk pilihan ya/tidak. -->
				<StatusToggle
					label="Setelah diproses"
					activeLabel="Publish"
					inactiveLabel="Draft"
					align="stretch"
					isActive={publish}
					disabled={isUploading}
					onChange={(next) => (publish = next)}
				/>

				{#if revertsToDraft && publishedCurve}
					<p
						class="flex items-start gap-2 rounded-lg bg-status-warning-soft px-3 py-2.5 text-xs leading-relaxed text-status-warning-strong"
						role="note"
					>
						<IconWarning class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
						<span>
							Kurva {year} sudah di-publish{publishedCurve.isEffective
								? ' dan sedang dipakai perhitungan'
								: ''}. Mengunggah ulang sebagai Draft membuatnya kembali draft, dan volume waduk
							tidak memakai kurva ini sampai di-publish lagi. Pilih <strong>Publish</strong> bila berkasnya
							sudah benar.
						</span>
					</p>
				{/if}

				<button
					type="button"
					onclick={() => void downloadTemplate()}
					disabled={templateMutation.isPending || isUploading}
					class="btn btn-ghost btn-sm h-9"
				>
					<IconDownload class="size-3.5" />
					{templateMutation.isPending ? 'Menyiapkan…' : 'Unduh Template'}
				</button>
			</aside>
		</div>
	</section>
</div>
