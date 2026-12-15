import type {
	FlowMeterProtocol,
	FlowMeterSource,
	FlowScheme,
	FlowSchemeChanges,
	FlowSchemeUnit
} from './model';
import { TAG_ADDRESS_MAX_LENGTH, TAG_PATH_MAX_LENGTH } from './tag-form';

/**
 * Sakelar skema debit per unit turbin (`PUT /plta/{id}/skema-debit`, Swagger
 * 15 Des 2026) — pengganti Mode isian. Hanya unit yang skemanya diubah yang
 * dikirim; aturan di sini menahan isian yang pasti ditolak server.
 */

export const FLOW_SCHEME_LABEL: Record<FlowScheme, string> = {
	debit_terukur: 'Debit terukur',
	swc_konstan: 'SWC konstan'
};

export const FLOW_SCHEME_HINT: Record<FlowScheme, string> = {
	debit_terukur: 'Debit dari meter realtime; SWC = 3,6 × debit ÷ beban.',
	swc_konstan: 'Debit = beban × SWC acuan ÷ 3,6. Untuk meter yang mati atau tidak ada.'
};

export const FLOW_METER_PROTOCOLS: readonly FlowMeterProtocol[] = [
	'opcua',
	'modbus',
	'sql',
	'rest'
];

export interface FlowMeterFormValues {
	protocol: FlowMeterProtocol;
	address: string;
	scale: number | null | undefined;
	offset: number | null | undefined;
	valuePath: string;
	timestampPath: string;
}

export interface FlowSchemeDraft {
	/** Skema tujuan; sama dengan skema sekarang = tidak berubah. */
	scheme: FlowScheme | null;
	meter: FlowMeterFormValues;
}

export type FlowSchemeDrafts = Record<number, FlowSchemeDraft>;

export interface FlowSchemeRowErrors {
	scheme?: string;
	address?: string;
	scale?: string;
	offset?: string;
	valuePath?: string;
	timestampPath?: string;
}

function isMeterProtocol(value: string | undefined): value is FlowMeterProtocol {
	return (FLOW_METER_PROTOCOLS as readonly string[]).includes(value ?? '');
}

/** Alamat meter bawaan form: cadangan saat dialihkan, lalu meter yang sedang dibaca. */
function meterFormFrom(unit: FlowSchemeUnit): FlowMeterFormValues {
	const known = unit.meterBackup ?? unit.source;
	return {
		protocol: isMeterProtocol(known?.protocol) ? known.protocol : 'opcua',
		address: known?.address ?? '',
		scale: 1,
		offset: 0,
		valuePath: '',
		timestampPath: ''
	};
}

export function flowSchemeDraftsFrom(units: readonly FlowSchemeUnit[]): FlowSchemeDrafts {
	return Object.fromEntries(
		units.map((unit) => [unit.unit, { scheme: unit.scheme, meter: meterFormFrom(unit) }])
	);
}

/**
 * Peralihan ke `debit_terukur` butuh alamat meter, kecuali meter yang dulu
 * aktif tersimpan sebagai cadangan (`cadangan_meter.aktif`). Placeholder yang
 * belum pernah aktif (mis. `ns=2;s=KDO.T1.OUTFLOW`) wajib diganti.
 */
export function needsMeterSource(unit: FlowSchemeUnit, target: FlowScheme | null): boolean {
	return target === 'debit_terukur' && unit.scheme !== 'debit_terukur' && !unit.meterBackup?.active;
}

/** Alamat meter ikut dikirim: wajib, atau cadangan aktifnya diganti pengguna. */
function shouldSendMeter(unit: FlowSchemeUnit, meter: FlowMeterFormValues): boolean {
	if (needsMeterSource(unit, 'debit_terukur')) return true;
	const backup = unit.meterBackup;
	return (
		!backup ||
		backup.protocol !== meter.protocol ||
		backup.address !== meter.address.trim() ||
		(meter.scale ?? 1) !== 1 ||
		(meter.offset ?? 0) !== 0
	);
}

function finiteOrUndefined(value: number | null | undefined): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function parseMeter(meter: FlowMeterFormValues): {
	source?: FlowMeterSource;
	errors: FlowSchemeRowErrors;
} {
	const errors: FlowSchemeRowErrors = {};
	const address = meter.address.trim();
	if (!address) errors.address = 'Isi alamat meter.';
	else if (address.length > TAG_ADDRESS_MAX_LENGTH) {
		errors.address = `Maksimal ${TAG_ADDRESS_MAX_LENGTH} karakter.`;
	}

	const scale = finiteOrUndefined(meter.scale) ?? 1;
	if (meter.scale !== null && meter.scale !== undefined && !Number.isFinite(meter.scale)) {
		errors.scale = 'Isi angka.';
	} else if (scale === 0) errors.scale = 'Skala tidak boleh 0.';
	const offset = finiteOrUndefined(meter.offset) ?? 0;

	const isRest = meter.protocol === 'rest';
	const valuePath = meter.valuePath.trim();
	const timestampPath = meter.timestampPath.trim();
	if (isRest && valuePath.length > TAG_PATH_MAX_LENGTH) {
		errors.valuePath = `Maksimal ${TAG_PATH_MAX_LENGTH} karakter.`;
	}
	if (isRest && timestampPath.length > TAG_PATH_MAX_LENGTH) {
		errors.timestampPath = `Maksimal ${TAG_PATH_MAX_LENGTH} karakter.`;
	}

	if (Object.keys(errors).length > 0) return { errors };
	return {
		errors,
		source: {
			protocol: meter.protocol,
			address,
			scale,
			offset,
			...(isRest ? { valuePath: valuePath || null, timestampPath: timestampPath || null } : {})
		}
	};
}

export type ParsedFlowSchemes =
	| { ok: true; changes: FlowSchemeChanges; errors: Record<number, FlowSchemeRowErrors> }
	| { ok: false; errors: Record<number, FlowSchemeRowErrors> };

export function parseFlowSchemeDrafts(
	units: readonly FlowSchemeUnit[],
	drafts: FlowSchemeDrafts
): ParsedFlowSchemes {
	const changes: FlowSchemeChanges = {};
	const errors: Record<number, FlowSchemeRowErrors> = {};

	for (const unit of units) {
		const draft = drafts[unit.unit];
		if (!draft || draft.scheme === null || draft.scheme === unit.scheme) continue;

		if (draft.scheme === 'swc_konstan') {
			if (unit.referenceSwc === null) {
				errors[unit.unit] = {
					scheme: 'Belum ada SWC acuan. Isi SWC unit atau SWC PLTA lewat Konstanta dulu.'
				};
				continue;
			}
			changes[unit.unit] = { scheme: 'swc_konstan' };
			continue;
		}

		if (!shouldSendMeter(unit, draft.meter)) {
			changes[unit.unit] = { scheme: 'debit_terukur' };
			continue;
		}
		const meter = parseMeter(draft.meter);
		if (!meter.source) {
			errors[unit.unit] = meter.errors;
			continue;
		}
		changes[unit.unit] = { scheme: 'debit_terukur', source: meter.source };
	}

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return { ok: true, changes, errors };
}

export function hasFlowSchemeChanges(units: readonly FlowSchemeUnit[], drafts: FlowSchemeDrafts) {
	return units.some((unit) => {
		const target = drafts[unit.unit]?.scheme ?? null;
		return target !== null && target !== unit.scheme;
	});
}
