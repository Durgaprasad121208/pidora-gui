// Shared TypeScript types for PIDORA Studio

/** One page of a list from the backend. */
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
