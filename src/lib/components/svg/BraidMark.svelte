<script lang="ts">
	// Braid motif — three sine strands at 120° phase offset.
	// The over/under illusion comes from z-order of the strokes.

	export let width: number = 64;
	export let height: number = 14;
	export let period: number = 28;
	export let stroke: string | undefined = undefined;
	export let strokeWidth: number = 1.1;
	export let strands: number = 3;
	export let samples: number = 80;

	$: yMid = height / 2;
	$: amp = height / 2 - strokeWidth;

	$: paths = Array.from({ length: strands }, (_, s) => {
		const phase = (s * 2 * Math.PI) / strands;
		let d = '';
		for (let i = 0; i <= samples; i++) {
			const x = (i / samples) * width;
			const y = yMid + amp * Math.sin((x / period) * 2 * Math.PI + phase);
			d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
		}
		return d;
	});
</script>

<svg
	{width}
	{height}
	viewBox="0 0 {width} {height}"
	display="block"
	overflow="visible"
	aria-hidden="true"
>
	{#each paths as d}
		<path
			{d}
			fill="none"
			stroke={stroke || 'currentColor'}
			stroke-width={strokeWidth}
			stroke-linecap="round"
		/>
	{/each}
</svg>
