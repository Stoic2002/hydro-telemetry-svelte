<script lang="ts">
	import IconPlay from '~icons/ph/play';
	import IconPlus from '~icons/ph/plus';
	import IconSave from '~icons/ph/floppy-disk';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import {
		createCreateTagMutation,
		createFormulaDictionaryQuery,
		createPLTATagsQuery,
		createParameterCatalogQuery,
		createProtocolCatalogQuery,
		createTestTagSourceMutation,
		createUpdateTagMutation
	} from '../api/queries';
	import FormulaEditor from './FormulaEditor.svelte';
	import TagTestResult from './TagTestResult.svelte';
	import {
		emptyFormulaForm,
		formulaCodePattern,
		formulaFormFrom,
		formulaSeriesOptions,
		parseFormulaForm,
		type FormulaFormValues
	} from '../formula-form';
	import { getTagSaveErrorDetail, getTagTestErrorDetail } from '../error';
	import type { PlantTag, TagInputProtocol, TagSourceTestResult } from '../model';
	import {
		DERIVED_KIND_OPTIONS,
		TAG_ADDRESS_MAX_LENGTH,
		TAG_LABEL_MAX_LENGTH,
		TAG_PANEL_OPTIONS,
		TAG_PATH_MAX_LENGTH,
		TAG_PROTOCOL_OPTIONS,
		TAG_STATION_MAX_LENGTH,
		CUSTOM_CODE_MAX_LENGTH,
		derivedKindConfig,
		isCustomParameter,
		isTestableProtocol,
		parseTagSourceTest,
		TAG_LIST_KEY_MAX_LENGTH,
		emptyTagForm,
		parseTagEdit,
		parseTagForm,
		tagFormFromTag,
		tagParameterOptions,
		type DerivedKind,
		type TagFormValues
	} from '../tag-form';

	interface Props {
		isOpen: boolean;
		pltaId: string;
		plantName: string;
		/** Diisi = mode Ubah (`PATCH /tags/{id}`); `null` = tambah parameter baru. */
		tag?: PlantTag | null;
		onClose: () => void;
	}

	let { isOpen, pltaId, plantName, tag = null, onClose }: Props = $props();

	/**
	 * Daftarkan parameter baru untuk satu PLTA (khusus admin, `POST /tags`).
	 * Bidang lanjutan (skala, batas valid) berbawaan aman, jadi form inti cukup
	 * parameter, protokol, dan alamat. Protokol **Formulasi** (`derived`, sejak
	 * Swagger 9 Nov 2026) mengunci parameter dan alamatnya sesuai jenisnya.
	 *
	 * Mode **Ubah** (Swagger 10 Des 2026): parameter, station, dan jenis
	 * formulasi terkunci — riwayat bacaan berkunci identitas itu, dan server
	 * menolak mengubahnya. Hanya bidang yang berubah yang dikirim.
	 */
	const createMutation = createCreateTagMutation();
	const updateMutation = createUpdateTagMutation();
	const protocolsQuery = createProtocolCatalogQuery(() => isOpen);
	const catalogQuery = createParameterCatalogQuery(() => isOpen);
	const parameterOptions = $derived(tagParameterOptions(catalogQuery.data));
	/** Contoh placeholder rahasia; server mengganti `${…}` dengan variabel lingkungannya. */
	const ENV_PLACEHOLDER = '${NAMA_ENV}';

	let values = $state<TagFormValues>(emptyTagForm());
	let initialValues = $state<TagFormValues>(emptyTagForm());
	let formulaValues = $state<FormulaFormValues>(emptyFormulaForm());
	let showErrors = $state(false);
	let serverProblems = $state<{ message: string; problems: string[] } | null>(null);
	/** Satuan terakhir yang diisi otomatis; isian tangan pengguna tidak ditimpa. */
	let autoUnit = $state('');

	/**
	 * Uji sumber REST / OPC UA dari isian form, tanpa menyimpan (`POST
	 * /tags/uji`, Swagger 15 Des 2026). `listKey` hanya bantuan mencari Jalur
	 * nilai pada respons berupa list dan tidak ikut disimpan.
	 */
	const testMutation = createTestTagSourceMutation();
	let listKey = $state('');
	let listKeyError = $state<string | undefined>(undefined);
	let testResult = $state<TagSourceTestResult | null>(null);
	let testFailure = $state<{ message: string; problems: string[] } | null>(null);

	async function testSource() {
		testResult = null;
		testFailure = null;
		const parsedTest = parseTagSourceTest(values, listKey);
		listKeyError = parsedTest.ok ? undefined : parsedTest.errors.listKey;
		if (!parsedTest.ok) {
			showErrors = true;
			return;
		}
		try {
			testResult = await testMutation.mutateAsync(parsedTest.input);
		} catch (error) {
			testFailure = getTagTestErrorDetail(error);
		}
	}

	// Membuka sheet untuk tag lain tidak boleh membawa isian lama.
	$effect(() => {
		if (!isOpen) return;
		void pltaId;
		values = tag ? tagFormFromTag(tag) : emptyTagForm();
		initialValues = tag ? tagFormFromTag(tag) : emptyTagForm();
		formulaValues = tag?.formula ? formulaFormFrom(tag.formula) : emptyFormulaForm();
		showErrors = false;
		serverProblems = null;
		autoUnit = '';
		listKey = '';
		listKeyError = undefined;
		testResult = null;
		testFailure = null;
	});

	const isEdit = $derived(tag !== null);
	const isDerived = $derived(values.protocol === 'derived');
	const isSwc = $derived(isDerived && values.derivedKind === 'swc');
	const isRumus = $derived(isDerived && values.derivedKind === 'rumus');
	/** Parameter kustom (nama baru, §12.1): nama wajib, station = KODE. */
	const isCustom = $derived(!isDerived && isCustomParameter(values.parameter));
	/**
	 * Bidang `panel` tag hanya menentukan letak baris parameter KUSTOM dan
	 * RUMUS kustom (Swagger `POST /tags`: "bawaan `dam`"). Parameter resmi
	 * (TMA, beban, …) letaknya tetap di skema panel harian server, jadi
	 * pilihan Panel tidak ditawarkan untuknya: dulu form menulis "Tidak di
	 * panel" untuk parameter yang jelas tampil di Hulu (laporan Robi 15 Des
	 * 2026). Kosong = bawaan server, Bendungan.
	 */
	const hasPanelChoice = $derived(isCustom || isRumus);
	const panelOptions = TAG_PANEL_OPTIONS.map((option) =>
		option.value === '' ? { ...option, label: 'Bawaan (Bendungan)' } : option
	);

	// Kamus hanya dimuat saat rumus kustom dipilih; statis per rilis server.
	const dictionaryQuery = createFormulaDictionaryQuery(() => isOpen && isRumus);
	const formulaParsed = $derived(parseFormulaForm(formulaValues, dictionaryQuery.data));
	const formulaErrors = $derived(showErrors ? formulaParsed.errors : { rows: {} });
	const formula = $derived(formulaParsed.ok ? formulaParsed.formula : null);

	const parseOptions = $derived({
		formula: isRumus ? formula : null,
		codePattern: formulaCodePattern(dictionaryQuery.data)
	});
	const parsed = $derived(parseTagForm(pltaId, values, parseOptions));
	const edit = $derived(tag ? parseTagEdit(tag, initialValues, values, parseOptions) : null);
	const activeResult = $derived(edit ?? parsed);
	const errors = $derived(showErrors && !activeResult.ok ? activeResult.errors : {});
	const isDirty = $derived(
		edit
			? !edit.ok || Object.keys(edit.input).length > 0
			: JSON.stringify(values) !== JSON.stringify(emptyTagForm()) ||
					(isRumus && JSON.stringify(formulaValues) !== JSON.stringify(emptyFormulaForm()))
	);
	/** Kode rumus seperti yang akan dikirim, untuk Uji rumus. */
	const formulaCode = $derived(values.station.trim().toUpperCase());
	/**
	 * Tag aktif PLTA ini untuk pilihan Deret variabel rumus (14 Des 2026),
	 * dimuat hanya saat jenis Rumus kustom dipilih. 200 = batas `limit` server.
	 */
	const formulaTagsQuery = createPLTATagsQuery(
		() => (isOpen && isRumus ? pltaId : ''),
		() => ({ page: 1, limit: 200, enabled: true })
	);
	const parameterLabels = $derived(
		Object.fromEntries((catalogQuery.data ?? []).map((item) => [item.key, item.label]))
	);
	const formulaSeries = $derived(
		formulaSeriesOptions(formulaTagsQuery.data?.items ?? [], parameterLabels, formulaCode)
	);
	const formulaSeriesStatus = $derived<'loading' | 'error' | 'ready'>(
		formulaTagsQuery.isError ? 'error' : formulaTagsQuery.isPending ? 'loading' : 'ready'
	);
	const isPending = $derived(createMutation.isPending || updateMutation.isPending);
	const protocolConfig = $derived(
		TAG_PROTOCOL_OPTIONS.find((option) => option.value === values.protocol) ??
			TAG_PROTOCOL_OPTIONS[0]
	);
	/**
	 * Aturan isian dari `GET /protocol`: format alamat, kapan mulai terbaca, dan
	 * apakah kliennya menyala di server ini. Bila belum termuat, petunjuk
	 * tertulis FE yang tampil.
	 */
	const serverProtocol = $derived(
		protocolsQuery.data?.find((item) => item.key === values.protocol)
	);
	const addressHint = $derived(
		serverProtocol
			? `Format: ${serverProtocol.addressFormat}. Mulai terbaca: ${serverProtocol.effective}.`
			: protocolConfig.addressHint
	);
	const addressPlaceholder = $derived(
		serverProtocol?.addressExamples[0] ?? protocolConfig.addressPlaceholder
	);
	const envHint = $derived(
		serverProtocol && serverProtocol.envPlaceholders.length > 0
			? ` Tersedia: ${serverProtocol.envPlaceholders.map((name) => `\${${name}}`).join(', ')}.`
			: ''
	);
	/**
	 * Tag formulasi tidak bisa berganti protokol: parameternya dikunci jenisnya.
	 * Parameter kustom bukan formulasi — hitungan dari parameter lain memakai
	 * rumus kustom, dan server menolak `derived` untuknya.
	 */
	const protocolOptions = $derived(
		TAG_PROTOCOL_OPTIONS.filter(
			(option) => !(isEdit || isCustom) || option.value !== 'derived'
		).map((option) => ({ value: option.value, label: option.label }))
	);
	const tagName = $derived(
		tag
			? `${tag.label ?? catalogQuery.data?.find((item) => item.key === tag.parameter)?.label ?? tag.parameter}${tag.station ? ` · ${tag.station}` : ''}`
			: ''
	);

	function changeParameter(next: string) {
		values.parameter = next;
		const unit = catalogQuery.data?.find((item) => item.key === next)?.unit ?? '';
		if (values.unit === '' || values.unit === autoUnit) {
			values.unit = unit;
			autoUnit = unit;
		}
	}

	/**
	 * Alamat bawaan "upload" hanya masuk akal untuk input manual. Formulasi
	 * mengunci parameternya; meninggalkan formulasi melepas kunci itu.
	 */
	function changeProtocol(next: string) {
		const protocol = next as TagInputProtocol;
		const wasDerived = values.protocol === 'derived';
		const address = values.address.trim();
		values.protocol = protocol;
		if (protocol === 'derived') {
			changeDerivedKind(values.derivedKind);
			return;
		}
		if (wasDerived) {
			values.parameter = '';
			values.address = protocol === 'upload' ? 'upload' : '';
			return;
		}
		if (protocol === 'upload' && address === '') values.address = 'upload';
		else if (protocol !== 'upload' && address === 'upload') values.address = '';
	}

	function changeDerivedKind(next: string) {
		values.derivedKind = next as DerivedKind;
		changeParameter(derivedKindConfig(values.derivedKind).parameter);
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		showErrors = true;
		serverProblems = null;
		if (tag && edit) {
			if (!edit.ok || Object.keys(edit.input).length === 0) return;
			try {
				await updateMutation.mutateAsync({ tagId: tag.id, changes: edit.input });
				notificationStore.addToast({
					type: 'success',
					message: `${tagName} di ${plantName} diperbarui`
				});
				onClose();
			} catch (error) {
				serverProblems = getTagSaveErrorDetail(error);
			}
			return;
		}
		if (!parsed.ok) return;

		try {
			const created = await createMutation.mutateAsync(parsed.input);
			const name =
				created.label ??
				catalogQuery.data?.find((item) => item.key === created.parameter)?.label ??
				created.parameter;
			notificationStore.addToast({
				type: 'success',
				message: isCustomParameter(created.parameter)
					? `${name} ditambahkan ke ${plantName} dengan KODE ${created.station}`
					: `${name}${created.station ? ` · ${created.station}` : ''} ditambahkan ke ${plantName}`
			});
			onClose();
		} catch (error) {
			serverProblems = getTagSaveErrorDetail(error);
		}
	}
</script>

<Sheet
	{isOpen}
	title={isEdit ? 'Ubah parameter' : 'Tambah parameter'}
	isDismissible={!isPending}
	{isDirty}
	{onClose}
>
	{#snippet description()}
		{#if isEdit}
			{tagName} di {plantName}. Parameter dan station tidak bisa diubah; untuk memindahkannya,
			tambah parameter baru lalu hapus yang lama.
		{:else}
			Sumber data baru untuk {plantName}.
		{/if}
	{/snippet}

	<form id="tag-form" onsubmit={save} class="flex flex-col gap-6" novalidate>
		{#if serverProblems}
			<Banner tone="danger" title={serverProblems.message}>
				{#if serverProblems.problems.length > 0}
					<ul class="list-disc pl-4">
						{#each serverProblems.problems as problem (problem)}<li>{problem}</li>{/each}
					</ul>
				{/if}
				Tidak ada yang tersimpan.
			</Banner>
		{/if}

		<section class="flex flex-col gap-4">
			<Select
				label="Parameter"
				placeholder="Pilih parameter"
				value={values.parameter}
				onValueChange={changeParameter}
				options={isRumus ? [{ value: 'rumus', label: 'Rumus kustom · rumus' }] : parameterOptions}
				disabled={isPending || catalogQuery.isLoading || isDerived || isEdit}
				error={errors.parameter}
				hint={isDerived
					? 'Ditentukan jenis formulasi yang dipilih di bawah.'
					: isCustom
						? 'Parameter dengan nama baru: isi namanya di bawah. Datanya tampil di panel harian, tren, dan laporan seperti parameter lain.'
						: 'Belum ada di daftar? Pilih Parameter Kustom. Untuk parameter yang dihitung server, pilih protokol Formulasi.'}
			/>
			<div class="grid gap-4 sm:grid-cols-2">
				<Input
					label={isSwc
						? 'Unit turbin'
						: isRumus
							? 'Kode rumus'
							: isCustom
								? 'KODE (opsional)'
								: 'Station (opsional)'}
					placeholder={isSwc
						? 'mis. T1'
						: isRumus
							? 'mis. EFISIENSI_TOTAL'
							: isCustom
								? 'mis. DEBIT_IRIGASI_KANAN'
								: 'mis. G1, KANAN'}
					maxlength={isCustom ? CUSTOM_CODE_MAX_LENGTH : TAG_STATION_MAX_LENGTH}
					bind:value={values.station}
					disabled={isPending || isEdit}
					error={errors.station}
					hint={isSwc
						? 'Satu tag per unit turbin.'
						: isRumus
							? 'Huruf besar, angka, dan garis bawah. Hasilnya tampil sebagai deret rumus dengan kode ini di panel harian, tren, dan laporan.'
							: isCustom
								? 'Kosongkan agar dibuat dari nama (Debit Irigasi Kanan → DEBIT_IRIGASI_KANAN). Tidak bisa diubah sesudah disimpan.'
								: 'Kosongkan bila hanya satu sumber.'}
				/>
				<Input
					label="Satuan (opsional)"
					placeholder="mis. mdpl, m3/s"
					bind:value={values.unit}
					disabled={isPending}
				/>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<Input
					label={isCustom ? 'Nama parameter baru' : 'Nama tampilan (opsional)'}
					placeholder={isCustom ? 'mis. Debit Irigasi Kanan' : undefined}
					maxlength={TAG_LABEL_MAX_LENGTH}
					bind:value={values.label}
					disabled={isPending}
					error={errors.label}
				/>
				{#if hasPanelChoice}
					<Select
						label="Panel Hidrologi Harian"
						bind:value={values.panel}
						options={panelOptions}
						disabled={isPending}
					/>
				{:else}
					<div class="flex flex-col gap-1.5">
						<span class="field-label">Panel Hidrologi Harian</span>
						<p class="text-xs leading-5 text-text-muted">
							Ditentukan server untuk parameter ini. Pilihan panel hanya untuk Parameter Kustom dan
							Rumus kustom.
						</p>
					</div>
				{/if}
			</div>
		</section>

		<section class="flex flex-col gap-4 border-t border-surface-overlay pt-5">
			<Select
				label="Protokol"
				value={values.protocol}
				onValueChange={changeProtocol}
				options={isEdit && isDerived
					? [{ value: 'derived', label: protocolConfig.label }]
					: protocolOptions}
				disabled={isPending || (isEdit && isDerived)}
			/>
			{#if serverProtocol && !serverProtocol.active}
				<p class="text-xs leading-5 text-status-warning-strong">
					Klien {serverProtocol.label} tidak menyala di server ini: parameter boleh disimpan, tetapi nilainya
					tidak akan terbaca.
				</p>
			{/if}
			{#if isDerived}
				<Select
					label="Jenis formulasi"
					value={values.derivedKind}
					onValueChange={changeDerivedKind}
					options={DERIVED_KIND_OPTIONS.map((option) => ({
						value: option.value,
						label: option.label
					}))}
					disabled={isPending || isEdit}
					hint="Dihitung server tiap jam, mulai siklus jam berikutnya setelah disimpan. Maksimal 50 rumus per PLTA."
				/>
				{#if isSwc}
					<!--
						Ditulis langsung, bukan tooltip: harus dibaca sebelum menyimpan.
						Satu unit bertanda mengubah cara total debit PLTA dihitung.
					-->
					<p class="text-xs leading-5 text-status-warning-strong">
						Debit unit = beban unit × SWC ÷ 3,6. Tandai <strong>semua</strong> unit turbin PLTA ini: begitu
						ada satu unit bertanda, total debit PLTA = jumlah unit yang bertanda.
					</p>
				{/if}
				{#if isRumus}
					{#if dictionaryQuery.isError}
						<p class="text-xs text-status-warning-strong">
							Kamus rumus belum termuat; pilihan konstanta belum tersedia.
						</p>
					{/if}
					<FormulaEditor
						bind:values={formulaValues}
						errors={formulaErrors}
						dictionary={dictionaryQuery.data}
						seriesOptions={formulaSeries}
						seriesStatus={formulaSeriesStatus}
						{parameterOptions}
						disabled={isPending}
						{pltaId}
						code={formulaCode}
						{formula}
						onInvalidTest={() => (showErrors = true)}
					/>
				{/if}
			{:else}
				<Input
					label={protocolConfig.addressLabel}
					placeholder={addressPlaceholder}
					maxlength={TAG_ADDRESS_MAX_LENGTH}
					bind:value={values.address}
					disabled={isPending}
					error={errors.address}
					hint={addressHint}
				/>

				{#if values.protocol === 'rest'}
					<div class="flex flex-col gap-1.5">
						<div class="flex items-center gap-1.5">
							<label for="tag-http-headers" class="field-label">Header HTTP (opsional)</label>
							<InfoTip
								label="Keterangan Header HTTP"
								text={`Satu per baris. Rahasia ditulis sebagai ${ENV_PLACEHOLDER} yang diizinkan server.${envHint}`}
							/>
						</div>
						<textarea
							id="tag-http-headers"
							rows="3"
							placeholder={'Authorization: Bearer ${API_TOKEN}'}
							bind:value={values.httpHeaders}
							disabled={isPending}
							aria-invalid={errors.httpHeaders ? 'true' : undefined}
							aria-describedby={errors.httpHeaders ? 'tag-http-headers-error' : undefined}
							class={`field min-h-20 py-2 font-mono text-xs ${errors.httpHeaders ? 'field-invalid' : ''}`}
						></textarea>
						{#if errors.httpHeaders}
							<span
								id="tag-http-headers-error"
								class="text-xs font-medium text-status-danger-strong"
							>
								{errors.httpHeaders}
							</span>
						{/if}
					</div>
					<div class="grid gap-4 sm:grid-cols-2">
						<Input
							label="Jalur nilai (opsional)"
							placeholder="[data.nama_station=X].data.tma"
							maxlength={TAG_PATH_MAX_LENGTH}
							bind:value={values.valuePath}
							disabled={isPending}
							error={errors.valuePath}
						/>
						<Input
							label="Jalur waktu (opsional)"
							maxlength={TAG_PATH_MAX_LENGTH}
							bind:value={values.timestampPath}
							disabled={isPending}
							error={errors.timestampPath}
						/>
					</div>
				{/if}

				{#if isTestableProtocol(values.protocol)}
					<!--
						Uji sumber (15 Des 2026): membaca nilai sekarang dengan isian di
						atas plus skala, offset, dan batas di bawah — tanpa menyimpan.
					-->
					<div
						class="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-overlay/40 p-3.5"
					>
						{#if values.protocol === 'rest'}
							<Input
								label="Kunci daftar (opsional, hanya untuk uji)"
								placeholder="data.nama_station"
								maxlength={TAG_LIST_KEY_MAX_LENGTH}
								bind:value={listKey}
								disabled={isPending || testMutation.isPending}
								error={listKeyError}
								hint="Untuk respons berupa daftar: sub-jalur pembeda tiap elemen, supaya hasil uji menampilkan isi tiap elemen dan Jalur nilai mudah ditemukan."
							/>
						{/if}
						<div class="flex flex-wrap items-center gap-3">
							<Button
								type="button"
								variant="ghost"
								isLoading={testMutation.isPending}
								disabled={isPending || testMutation.isPending}
								onclick={() => void testSource()}
							>
								{#snippet leftIcon()}<IconPlay class="size-4" />{/snippet}
								Uji sumber
							</Button>
							<span class="text-xs text-text-muted" role="status">
								{testMutation.isPending
									? values.protocol === 'opcua'
										? 'Menguji… node yang belum dipantau bisa sampai ±14 detik.'
										: 'Menguji…'
									: 'Membaca nilai sekarang tanpa menyimpan.'}
							</span>
						</div>
						{#if testFailure}
							<Banner tone="danger" title="Uji tidak bisa dijalankan">
								{testFailure.message}
								{#if testFailure.problems.length > 0}
									<ul class="list-disc pl-4">
										{#each testFailure.problems as problem (problem)}<li>{problem}</li>{/each}
									</ul>
								{/if}
							</Banner>
						{:else if testResult}
							<TagTestResult result={testResult} />
						{/if}
					</div>
				{/if}
			{/if}
		</section>

		<section class="flex flex-col gap-4 border-t border-surface-overlay pt-5">
			<div class="grid grid-cols-2 gap-4">
				{#if !isDerived}
					<Input
						label="Skala"
						hint="Biarkan skala 1 dan offset 0 bila bacaan tidak perlu dikonversi."
						type="number"
						step="any"
						bind:value={values.scale}
						disabled={isPending}
						error={errors.scale}
					/>
					<Input
						label="Offset"
						type="number"
						step="any"
						bind:value={values.offset}
						disabled={isPending}
						error={errors.offset}
					/>
				{/if}
				<Input
					label="Batas bawah"
					hint="Pembacaan di luar batas ditandai tidak wajar."
					type="number"
					step="any"
					placeholder="Tanpa batas"
					bind:value={values.minValid}
					disabled={isPending}
				/>
				<Input
					label="Batas atas"
					type="number"
					step="any"
					placeholder="Tanpa batas"
					bind:value={values.maxValid}
					disabled={isPending}
					error={errors.maxValid}
				/>
			</div>
			<StatusToggle
				label="Status parameter"
				align="stretch"
				isActive={values.enabled}
				disabled={isPending}
				onChange={(next) => (values.enabled = next)}
			/>
		</section>
	</form>

	{#snippet footer()}
		<div class="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
			<Button
				type="button"
				variant="ghost"
				disabled={isPending}
				onclick={onClose}
				class="w-full sm:w-auto"
			>
				Batal
			</Button>
			<Button
				type="submit"
				form="tag-form"
				isLoading={isPending}
				disabled={!isDirty}
				class="w-full sm:w-auto"
			>
				{#snippet leftIcon()}
					{#if isEdit}<IconSave class="size-4" />{:else}<IconPlus class="size-4" />{/if}
				{/snippet}
				{isPending ? 'Menyimpan…' : isEdit ? 'Simpan' : 'Tambah'}
			</Button>
		</div>
	{/snippet}
</Sheet>
