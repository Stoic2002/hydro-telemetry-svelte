import { getContext, setContext } from 'svelte';

const GUIDE_STEP = Symbol('guide-step');

/** Langkah yang sedang dibaca, mulai dari 1. Dibagikan ke semua `GuideTarget`. */
export function provideGuideStep(getStep: () => number): void {
	setContext(GUIDE_STEP, getStep);
}

export function useGuideStep(): () => number {
	return getContext<() => number>(GUIDE_STEP);
}
