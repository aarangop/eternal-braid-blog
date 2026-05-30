<script lang="ts">
	export let size: number = 22;
	export let on: boolean = false;
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill={on ? 'currentColor' : 'none'}
	stroke="currentColor"
	stroke-width="1.4"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path
		d="M9.5 21V9.5l4.2-6.6c.5-.7 1.5-.9 2.2-.4.5.3.7.8.6 1.4L15.3 9h5.1c1 0 1.7.9 1.5 1.9l-1.6 7.8c-.2 1-1 1.7-2 1.7H9.5z"
	/>
	<path d="M9.5 9.5H4.8c-.6 0-1 .4-1 1V20c0 .6.4 1 1 1h4.7" />
</svg>
