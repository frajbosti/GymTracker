export class ApiError extends Error {}

export type ApiClient = {
  get(path: string): Promise<unknown>;
  post(path: string, body: unknown): Promise<unknown>;
};

type ClientOptions = {
  baseUrl: string;
  email: string;
  password: string;
  fetch?: typeof fetch;
};

const loginFailed = 'Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD';

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return undefined;
  }
}

async function failure(res: Response): Promise<ApiError> {
  const body = await readJson(res);
  const { error, fields } = (typeof body === 'object' && body !== null ? body : {}) as { error?: unknown; fields?: unknown };
  let message = `API error ${res.status}`;
  if (typeof error === 'string') message += `: ${error}`;
  if (typeof fields === 'object' && fields !== null) {
    const details = Object.entries(fields)
      .map(([name, problems]) => `${name}: ${Array.isArray(problems) ? problems.join(', ') : String(problems)}`)
      .join('; ');
    if (details) message += ` (${details})`;
  }
  return new ApiError(message);
}

export function createApiClient({ baseUrl, email, password, fetch: fetchFn = globalThis.fetch }: ClientOptions): ApiClient {
  const base = baseUrl.replace(/\/+$/, '');
  let token: string | undefined;

  async function send(path: string, init: RequestInit): Promise<Response> {
    try {
      return await fetchFn(`${base}${path}`, init);
    } catch {
      throw new ApiError(`Cannot reach GymTracker API at ${base}`);
    }
  }

  async function login() {
    const res = await send('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 400 || res.status === 401) throw new ApiError(loginFailed);
    if (!res.ok) throw await failure(res);
    const data = (await readJson(res)) as { accessToken?: unknown } | undefined;
    if (typeof data?.accessToken !== 'string') throw new ApiError('Login failed: unexpected response from API');
    token = data.accessToken;
  }

  async function request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
    const call = () => {
      const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      return send(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    };
    if (!token) await login();
    let res = await call();
    if (res.status === 401) {
      // The access token may have expired: log in once more and retry once.
      await login();
      res = await call();
      if (res.status === 401) throw new ApiError(loginFailed);
    }
    if (!res.ok) throw await failure(res);
    const data = await readJson(res);
    if (data === undefined) throw new ApiError(`API error ${res.status}: response is not valid JSON`);
    return data;
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
  };
}
