import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client.js';

const password = 'test-password-123';
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const loginOk = (accessToken: string) => json(200, { accessToken, tokenType: 'Bearer', expiresIn: 3600, user: {} });

function setup() {
  const fetchMock = vi.fn<typeof fetch>();
  const client = createApiClient({ baseUrl: 'http://api.test/', email: 'agent@example.test', password, fetch: fetchMock });
  const headers = (call: number) => (fetchMock.mock.calls[call][1]?.headers ?? {}) as Record<string, string>;
  const url = (call: number) => String(fetchMock.mock.calls[call][0]);
  return { fetchMock, client, headers, url };
}

describe('createApiClient', () => {
  it('logs in first, then calls the endpoint with the Bearer token', async () => {
    const { fetchMock, client, headers, url } = setup();
    fetchMock.mockResolvedValueOnce(loginOk('token-1')).mockResolvedValueOnce(json(200, { exercises: [] }));

    await expect(client.get('/api/exercises?search=squat')).resolves.toEqual({ exercises: [] });

    expect(url(0)).toBe('http://api.test/api/auth/login');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ email: 'agent@example.test', password });
    expect(url(1)).toBe('http://api.test/api/exercises?search=squat');
    expect(headers(1).Authorization).toBe('Bearer token-1');
  });

  it('logs in only once for several calls', async () => {
    const { fetchMock, client } = setup();
    fetchMock
      .mockResolvedValueOnce(loginOk('token-1'))
      .mockResolvedValueOnce(json(200, { a: 1 }))
      .mockResolvedValueOnce(json(200, { b: 2 }));

    await client.get('/api/a');
    await client.get('/api/b');

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('sends a JSON body with post', async () => {
    const { fetchMock, client, headers } = setup();
    fetchMock.mockResolvedValueOnce(loginOk('token-1')).mockResolvedValueOnce(json(201, { program: { id: 'p1' } }));

    await expect(client.post('/api/programs', { name: 'Push' })).resolves.toEqual({ program: { id: 'p1' } });

    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[1][1]?.body).toBe('{"name":"Push"}');
    expect(headers(1)['Content-Type']).toBe('application/json');
  });

  it('logs in again once after a 401 and retries the request', async () => {
    const { fetchMock, client, headers } = setup();
    fetchMock
      .mockResolvedValueOnce(loginOk('token-1'))
      .mockResolvedValueOnce(json(401, { error: 'Authentication required' }))
      .mockResolvedValueOnce(loginOk('token-2'))
      .mockResolvedValueOnce(json(200, { ok: true }));

    await expect(client.get('/api/progress/summary')).resolves.toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(headers(3).Authorization).toBe('Bearer token-2');
  });

  it('reports a login problem when the second attempt is also 401', async () => {
    const { fetchMock, client } = setup();
    fetchMock
      .mockResolvedValueOnce(loginOk('token-1'))
      .mockResolvedValueOnce(json(401, { error: 'Authentication required' }))
      .mockResolvedValueOnce(loginOk('token-2'))
      .mockResolvedValueOnce(json(401, { error: 'Authentication required' }));

    await expect(client.get('/api/progress/summary')).rejects.toThrow(
      'Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD',
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('reports a login problem when the credentials are rejected', async () => {
    const { fetchMock, client } = setup();
    fetchMock.mockResolvedValueOnce(json(401, { error: 'Invalid email or password' }));

    const error = await client.get('/api/exercises').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as Error).message).toBe('Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('turns a 400 with field errors into a readable message', async () => {
    const { fetchMock, client } = setup();
    fetchMock
      .mockResolvedValueOnce(loginOk('token-1'))
      .mockResolvedValueOnce(json(400, { error: 'Invalid program details', fields: { name: ['Too small'], description: ['Too big', 'Bad'] } }));

    await expect(client.post('/api/programs', {})).rejects.toThrow(
      'API error 400: Invalid program details (name: Too small; description: Too big, Bad)',
    );
  });

  it.each([403, 404, 409, 500])('includes the status and message for %i', async (status) => {
    const { fetchMock, client } = setup();
    fetchMock.mockResolvedValueOnce(loginOk('token-1')).mockResolvedValueOnce(json(status, { error: 'Some problem' }));

    await expect(client.get('/api/x')).rejects.toThrow(`API error ${status}: Some problem`);
  });

  it('reports an unreachable API without throwing the raw error', async () => {
    const { fetchMock, client } = setup();
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    await expect(client.get('/api/exercises')).rejects.toThrow('Cannot reach GymTracker API at http://api.test');
  });

  it('handles an error response that is not JSON', async () => {
    const { fetchMock, client } = setup();
    fetchMock
      .mockResolvedValueOnce(loginOk('token-1'))
      .mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 502 }));

    await expect(client.get('/api/exercises')).rejects.toThrow(/^API error 502$/);
  });

  it('handles a successful response that is not JSON', async () => {
    const { fetchMock, client } = setup();
    fetchMock.mockResolvedValueOnce(loginOk('token-1')).mockResolvedValueOnce(new Response('ok', { status: 200 }));

    await expect(client.get('/api/exercises')).rejects.toThrow('API error 200: response is not valid JSON');
  });

  it('never puts the password or the token into error messages', async () => {
    const messages: string[] = [];
    for (const failing of [json(400, { error: 'Invalid program details', fields: { name: ['x'] } }), json(500, { error: 'Oops' })]) {
      const { fetchMock, client } = setup();
      fetchMock.mockResolvedValueOnce(loginOk('secret-token')).mockResolvedValueOnce(failing);
      messages.push(await client.get('/api/x').then(() => '', (e: Error) => e.message));
    }
    const { fetchMock, client } = setup();
    fetchMock.mockResolvedValueOnce(json(401, { error: 'Invalid email or password' }));
    messages.push(await client.get('/api/x').then(() => '', (e: Error) => e.message));

    for (const message of messages) {
      expect(message).not.toBe('');
      expect(message).not.toContain(password);
      expect(message).not.toContain('secret-token');
    }
  });
});
