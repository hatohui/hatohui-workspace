let baseUrl: string | undefined;
let adminKey: string | undefined;

export function setApiBaseUrl(url: string) {
  baseUrl = url;
}

export function getApiBaseUrl(): string {
  return getBaseUrl();
}

export function setAdminKey(key: string | undefined) {
  adminKey = key;
}

function getBaseUrl(): string {
  if (!baseUrl) {
    throw new Error(
      'API base URL is not configured. Call setApiBaseUrl() before making requests.',
    );
  }
  return baseUrl;
}

export class ApiError extends Error {
  readonly status: number;
  /** The JSON error body, when the server sent one */
  readonly body: Record<string, unknown> | null;

  constructor(
    status: number,
    statusText: string,
    body: Record<string, unknown> | null = null,
  ) {
    super(`Request failed: ${status} ${statusText}`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  /** A machine-readable code the server put in the body, if any */
  get code(): string | null {
    const code = this.body?.code;
    return typeof code === 'string' ? code : null;
  }
}

async function errorBodyOf(
  response: Response,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await response.json();
    return body && typeof body === 'object'
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export const customFetch = async <T>(
  url: string,
  options: RequestInit,
): Promise<T> => {
  const response = await fetch(`${getBaseUrl()}${url}`, {
    ...options,
    credentials: 'include',
    headers: adminKey
      ? { ...options.headers, 'x-admin-key': adminKey }
      : options.headers,
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      response.statusText,
      await errorBodyOf(response),
    );
  }

  const data: unknown =
    response.status === 204 ? undefined : await response.json();

  return { data, status: response.status, headers: response.headers } as T;
};

export default customFetch;
