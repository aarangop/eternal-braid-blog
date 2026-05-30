// Sample post catalogue + sample post body content.
// This file is for testing purposes only. Do not import from production code.
// Use $lib/api/client and $lib/adapters/post for production data.

import type { Post } from '$lib/types/frontend';

export const POSTS: Post[] = [
	{
		id: 'lump-of-matter',
		slug: 'lump-of-matter',
		title: 'The lump of matter that knows',
		dek: 'On the queer fact of self-aware stuff.',
		date: 'May 18, 2026',
		short: 'May',
		readTime: 9,
		pinned: true
	},
	{
		id: 'hofstadters-mirror',
		slug: 'hofstadters-mirror',
		title: "Hofstadter's mirror",
		dek: 'Why GEB still rearranges me twenty years on.',
		date: 'April 4, 2026',
		short: 'Apr',
		readTime: 12,
		pinned: true
	},
	{
		id: 'fugue-as-mind',
		slug: 'fugue-as-mind',
		title: 'The fugue as a model for thought',
		dek: 'Counterpoint and the trick of holding two voices at once.',
		date: 'March 9, 2026',
		short: 'Mar',
		readTime: 7,
		pinned: true
	},
	{
		id: 'small-infinities',
		slug: 'small-infinities',
		title: 'Small infinities',
		dek: 'Cantor in the kitchen.',
		date: 'February 22, 2026',
		short: 'Feb',
		readTime: 6
	},
	{
		id: 'invented-discovered',
		slug: 'invented-discovered',
		title: 'Invented, discovered, both',
		dek: 'On the dual citizenship of mathematics.',
		date: 'January 30, 2026',
		short: 'Jan',
		readTime: 8
	},
	{
		id: 'noise-floor',
		slug: 'noise-floor',
		title: 'Consciousness and the noise floor',
		dek: 'What stays when you turn the gain all the way down.',
		date: 'December 12, 2025',
		short: 'Dec',
		readTime: 10
	},
	{
		id: 'turing-forgets',
		slug: 'turing-forgets',
		title: 'What the Turing test forgets',
		dek: 'Behavior is not the only window.',
		date: 'November 1, 2025',
		short: 'Nov',
		readTime: 7
	},
	{
		id: 'silence-bach',
		slug: 'silence-bach',
		title: 'The silences inside Bach',
		dek: 'On the rests that make the lines speak.',
		date: 'October 6, 2025',
		short: 'Oct',
		readTime: 5
	}
];

// Body content for the sample post we render fully.
export const SAMPLE_POST: Post = {
	id: 'lump-of-matter',
	slug: 'lump-of-matter',
	title: 'The lump of matter that knows',
	dek: 'On the queer fact of self-aware stuff.',
	date: 'May 18, 2026',
	short: 'May',
	readTime: 9,
	body: `<p>There is a particular kind of vertigo I get late at night, sitting still, when it occurs to me — not as a thought but as a small physical jolt — that I am a piece of the world that has somehow folded over on itself and begun to know that it exists. The lamp on the desk does not know. The book under my hand does not know. I cannot point to the moment in my evolutionary past when knowing arrived, and yet here it is, plainly, in the room with me.</p>
<p>Hofstadter writes about strange loops; I find I cannot really write about anything else for very long. Whatever I sit down to consider — a piece of music, a proof I half-remember, a person I love — eventually I notice the loop closing somewhere inside it. Music is a structure that listens to itself. A proof is a sentence about sentences. Loving another person is, in part, the recursive trick of imagining their imagining of you. The closing of the loop seems to be the thing that lets meaning hold any weight at all.</p>
<p>It is tempting, when you are this kind of person, to treat the loop as a metaphysical magic trick — a place where you can stash mystery and stop having to look at it. I keep trying not to. The loop is real, but it is also a process that takes minutes, attention, blood sugar. It is built out of cells that are themselves doing nothing more mysterious than the world's most ordinary chemistry. The mystery, if there is one, is the lamination — the way a perfectly ordinary process, repeated and folded enough times, eventually starts pointing at itself.</p>
<p>What I want to write about, here, is the shape of that lamination. Not the answer to it; I do not have an answer. The shape. Where it shows up, what it sounds like when you tap it. Music will come up a lot. Mathematics will come up a lot. So will small private things: the way a child notices their own breath for the first time, the way grief rearranges what counts as the self, what it is like to lose a word and then have it given back. I think these are all the same essay, written in different rooms.</p>
<p>I have been calling this place Eternal Braid because the only honest title I could think of was already taken, and because a braid is, in the end, what I keep seeing. Three strands, none of them sufficient on their own, none of them ever quite touching except where they cross. It is a thing you can hold in your hand and it is also a thing that, if you stare at it long enough, begins to look like a small picture of how the world holds itself together.</p>
<p>I do not know how often I will write here. The hope is: when there is something I have not been able to put down. The hope is also that you will sit with it for the length of an essay, the way I tried to sit still long enough to write it.</p>`
};

// Helper to get a post by slug (for tests)
export function getPostBySlug(slug: string): Post | undefined {
	if (slug === 'lump-of-matter') {
		return SAMPLE_POST;
	}
	return POSTS.find((p) => p.slug === slug);
}

// Helper to get pinned posts (for tests)
export function getPinnedPosts(): Post[] {
	return POSTS.filter((p) => p.pinned);
}

// Helper to get recent posts (for tests)
export function getRecentPosts(): Post[] {
	return POSTS.filter((p) => !p.pinned);
}
