/**
 * Frontend type definitions
 * Contract: specifications/04_frontend_backend_integration/contract.md
 */

/**
 * Frontend post interface optimized for display
 *
 * Maps from backend PostResponse via adapter
 */
export interface Post {
  id: string; // UUID from backend
  title: string; // Direct from backend
  dek: string; // Backend's 'description' field
  date: string; // Formatted from backend's 'createdAt' (e.g., "May 18, 2026")
  short: string; // Short month from date (e.g., "May")
  readTime: number; // Calculated from markdown length (250 words/min avg)
  pinned?: boolean; // From DB field (was: hardcoded list)
  body?: string; // Rendered HTML from markdown
  slug: string; // Direct from backend (for navigation)
  stats?: {
    // Optional stats display
    views: number;
    likes: number;
  };
}

/**
 * Page load result with error handling
 */
export interface LoadResult<T> {
  data?: T;
  error?: {
    message: string;
    status: number;
  };
}
