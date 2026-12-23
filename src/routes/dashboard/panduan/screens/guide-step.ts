import { getContext, setContext } from 'svelte';

const GUIDE_STEP = Symbol('guide-step');

interface GuideStepContext {
	/** Langkah yang sedang dibaca, mulai dari 1. */
	current: () => number;
	/** Langkah yang nomornya sedang ditunjuk kursor. */
	hovered: () => number | null;
}

/** Dibagikan ke semua `GuideTarget` di dalam satu gambar. */
export function provideGuideStep(context: GuideStepContext): void {
	setContext(GUIDE_STEP, context);
}

export function useGuideStep(): () => number {
	return getContext<GuideStepContext>(GUIDE_STEP).current;
}

export function useHoveredGuideStep(): () => number | null {
	return getContext<GuideStepContext>(GUIDE_STEP).hovered;
}

const contains = (rect: DOMRect, x: number, y: number) =>
	x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

/**
 * Langkah di titik yang ditunjuk, atau `null`.
 *
 * Isi gambarnya `inert`, jadi klik di mana pun jatuh ke pembungkusnya dan
 * langkahnya dicari dari posisi. Bagian yang menutupi (panel geser, menu, kotak
 * konfirmasi) ditandai `data-guide-layer`: titik di dalamnya hanya mencari di
 * sana, supaya klik pada panel tidak memilih nomor di baliknya. Dari beberapa
 * sasaran yang bertumpuk, yang terkecil yang dimaksud.
 */
export function guideStepAt(root: Element, x: number, y: number): number | null {
	const layer = [...root.querySelectorAll('[data-guide-layer]')]
		.filter((node) => contains(node.getBoundingClientRect(), x, y))
		.at(-1);

	const hits = [...(layer ?? root).querySelectorAll('[data-guide-step]')].flatMap((node) => {
		const boxes = [node, node.querySelector(':scope > [data-guide-badge]')].flatMap((item) =>
			item ? [item.getBoundingClientRect()] : []
		);
		const hit = boxes.filter((box) => contains(box, x, y));
		return hit.length > 0
			? [
					{
						step: Number(node.getAttribute('data-guide-step')),
						size: Math.min(...hit.map((box) => box.width * box.height))
					}
				]
			: [];
	});

	return hits.sort((a, b) => a.size - b.size)[0]?.step ?? null;
}
