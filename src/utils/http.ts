export class ApiError extends Error {
  readonly status: number;
  readonly isNetworkError: boolean;

  constructor(message: string, status: number, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function isNetworkFetchError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === 'TypeError') return true;
  return /failed to fetch|networkerror|load failed|network request failed/i.test(err.message);
}

export type FetchJsonOptions = RequestInit & {
  token?: string;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
};

const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server right now. Please wait a moment and try again.';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const { token, fetchImpl = fetch, retryDelayMs = 350, ...init } = options;
  const method = String(init.method || 'GET').toUpperCase();
  const isIdempotent = method === 'GET' || method === 'HEAD';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const requestInit: RequestInit = {
    credentials: 'same-origin',
    cache: 'no-store',
    ...init,
    headers,
  };

  let res: Response;
  try {
    res = await fetchImpl(url, requestInit);
  } catch (err) {
    if (isIdempotent && isNetworkFetchError(err)) {
      await delay(retryDelayMs);
      try {
        res = await fetchImpl(url, requestInit);
      } catch (retryErr) {
        if (isNetworkFetchError(retryErr)) {
          throw new ApiError(NETWORK_ERROR_MESSAGE, 0, true);
        }
        throw retryErr;
      }
    } else if (isNetworkFetchError(err)) {
      throw new ApiError(NETWORK_ERROR_MESSAGE, 0, true);
    } else {
      throw err;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const serverMsg = (data as { error?: string }).error;
    throw new ApiError(serverMsg || `Request failed (${res.status})`, res.status, false);
  }
  return data as T;
}
