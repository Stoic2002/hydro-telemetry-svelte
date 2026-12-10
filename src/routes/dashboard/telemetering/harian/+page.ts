import { redirectToDefaultPLTA } from '$core/guards';

/** Pasangan `telemetering/bulanan/+page.ts`: tautan Hidrologi Harian tanpa `pltaId`. */
export const load = ({ url }) => redirectToDefaultPLTA('telemetering/harian', url.search, url);
