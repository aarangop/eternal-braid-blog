import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type Theme = 'light' | 'dark';
export type Palette = 'moss' | 'paper' | 'aged';

// Initialize theme from localStorage or default to 'light'
const initialTheme: Theme = browser
	? ((localStorage.getItem('eb-theme') as Theme) || 'light')
	: 'light';

// Initialize palette from localStorage or default to 'moss'
const initialPalette: Palette = browser
	? ((localStorage.getItem('eb-palette') as Palette) || 'moss')
	: 'moss';

export const theme = writable<Theme>(initialTheme);
export const palette = writable<Palette>(initialPalette);

// Subscribe to theme changes and persist to localStorage
if (browser) {
	theme.subscribe((value) => {
		localStorage.setItem('eb-theme', value);
	});

	palette.subscribe((value) => {
		localStorage.setItem('eb-palette', value);
	});
}

export function toggleTheme(): void {
	theme.update((current) => (current === 'light' ? 'dark' : 'light'));
}

export function setPalette(newPalette: Palette): void {
	palette.set(newPalette);
}
