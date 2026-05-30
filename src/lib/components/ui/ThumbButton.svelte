<script lang="ts">
	import ThumbIcon from '../svg/ThumbIcon.svelte';

	export let on: boolean = false;
	export let onclick: (() => void) | (() => Promise<void>) | undefined = undefined;

	function handleClick(): void {
		if (on) return; // Already liked, prevent action
		if (onclick) {
			onclick();
		}
	}
</script>

<button
	class="thumb"
	data-on={on}
	on:click={handleClick}
	on:keydown={(e) => {
		if ((e.key === 'Enter' || e.key === ' ') && onclick && !on) {
			e.preventDefault();
			onclick();
		}
	}}
	disabled={on}
	aria-pressed={on}
	aria-label={on ? 'Liked' : 'Like this post'}
	title={on ? 'Thank you' : 'A small private signal'}
>
	<ThumbIcon {on} />
</button>
