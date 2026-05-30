/**
 * Post adapter functions
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Transforms backend PostResponse to frontend Post interface
 */

import type { PostResponse } from '$lib/schemas/api';
import type { Post } from '$lib/types/frontend';
import { stripFrontMatter } from '$lib/utils/markdown';

/**
 * Calculate read time from markdown content
 * Assumes 250 words/min average reading speed
 *
 * @param markdown - Raw markdown content
 * @returns Read time in minutes (rounded up, min 1 minute)
 */
export function calculateReadTime(markdown: string): number {
  const content = stripFrontMatter(markdown);
  const words = content.trim().split(/\s+/).length;
  const minutes = words / 250;
  return Math.ceil(Math.max(1, minutes));
}

/**
 * Format ISO date to human-readable format
 *
 * @param isoDate - ISO 8601 date string
 * @returns Formatted date (e.g., "May 18, 2026")
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  };
  return date.toLocaleDateString('en-US', options);
}

/**
 * Extract short month from ISO date
 *
 * @param isoDate - ISO 8601 date string
 * @returns Short month (e.g., "May")
 */
export function getShortMonth(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

/**
 * Convert backend PostResponse to frontend Post interface
 *
 * @param postResponse - Backend API response
 * @param markdown - Optional markdown content for body and readTime
 * @returns Frontend Post object
 */
export function postResponseToPost(postResponse: PostResponse, markdown?: string): Post {
  const date = formatDate(postResponse.createdAt);
  const short = getShortMonth(postResponse.createdAt);
  const readTime = markdown ? calculateReadTime(markdown) : 0;

  return {
    id: postResponse.id,
    slug: postResponse.slug,
    title: postResponse.title,
    dek: postResponse.description || '',
    date,
    short,
    readTime,
    pinned: postResponse.pinned,
    stats: postResponse.stats,
    body: undefined // Set separately after markdown rendering
  };
}
