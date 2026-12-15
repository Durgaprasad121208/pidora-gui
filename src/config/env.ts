/**
 * Single source of truth for environment-driven configuration.
 */
const DEFAULT_BACKEND_BASE_URL = 'http://127.0.0.1:8100';

const resolveBackendBaseUrl = (): string => {
  const configured =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    DEFAULT_BACKEND_BASE_URL;
  return configured.trim().replace(/\/+$/, '');
};

/** Where the Next.js API routes forward to (server side). The browser never calls this URL directly. */
export const BACKEND_BASE_URL = resolveBackendBaseUrl();
