import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, type ApiClient } from './client.js';
import { createProgram, registerTools, searchExercises, trainingSummary } from './tools.js';

function fakeClient() {
  const get = vi.fn<ApiClient['get']>();
  const post = vi.fn<ApiClient['post']>();
  return { client: { get, post } satisfies ApiClient, get, post };
}
const textOf = (result: { content: unknown }) => (result.content as { text: string }[])[0].text;
const squat = { id: '00000000-0000-4000-8000-000000000001', name: 'Squat', muscleGroup: 'Legs', equipment: 'Barbell' };

describe('isci_vaje', () => {
  it('sends only the provided parameters', async () => {
    const { client, get } = fakeClient();
    get.mockResolvedValue({ exercises: [{ ...squat, isActive: true }] });

    const result = await searchExercises.call(client, { search: 'squat', equipment: 'Barbell', muscleGroup: '' });

    expect(get).toHaveBeenCalledWith('/api/exercises?search=squat&equipment=Barbell');
    expect(result.isError).toBeUndefined();
    expect(JSON.parse(textOf(result))).toEqual([squat]);
  });

  it('sends no query string without parameters', async () => {
    const { client, get } = fakeClient();
    get.mockResolvedValue({ exercises: [squat] });

    await searchExercises.call(client, {});

    expect(get).toHaveBeenCalledWith('/api/exercises');
  });

  it('says so when nothing matches', async () => {
    const { client, get } = fakeClient();
    get.mockResolvedValue({ exercises: [] });

    const result = await searchExercises.call(client, { search: 'nothing' });

    expect(textOf(result)).toBe('No exercises found');
    expect(result.isError).toBeUndefined();
  });

  it('returns an API error as an error result', async () => {
    const { client, get } = fakeClient();
    get.mockRejectedValue(new ApiError('API error 400: Invalid catalog filters'));

    const result = await searchExercises.call(client, { search: 'a' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('API error 400: Invalid catalog filters');
  });

  it('rejects a 51-character search before calling the API', async () => {
    const { client, get } = fakeClient();

    const result = await searchExercises.call(client, { search: 'a'.repeat(51) });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('search');
    expect(get).not.toHaveBeenCalled();
  });

  it('rejects unknown parameters', async () => {
    const { client, get } = fakeClient();

    const result = await searchExercises.call(client, { query: 'squat' });

    expect(result.isError).toBe(true);
    expect(get).not.toHaveBeenCalled();
  });

  it('reports an unexpected response shape', async () => {
    const { client, get } = fakeClient();
    get.mockResolvedValue({ unexpected: true });

    const result = await searchExercises.call(client, {});

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('Unexpected response from GymTracker API');
  });
});

describe('povzetek_treningov', () => {
  it('returns the whole summary', async () => {
    const { client, get } = fakeClient();
    const summary = { totalCompleted: 2, weeks: [{ weekStart: '2026-11-30', count: 2 }] };
    get.mockResolvedValue(summary);

    const result = await trainingSummary.call(client, {});

    expect(get).toHaveBeenCalledWith('/api/progress/summary');
    expect(JSON.parse(textOf(result))).toEqual(summary);
  });

  it('rejects any parameter', async () => {
    const { client, get } = fakeClient();

    const result = await trainingSummary.call(client, { week: 1 });

    expect(result.isError).toBe(true);
    expect(get).not.toHaveBeenCalled();
  });

  it('returns an API error as an error result', async () => {
    const { client, get } = fakeClient();
    get.mockRejectedValue(new ApiError('Cannot reach GymTracker API at http://api.test'));

    const result = await trainingSummary.call(client, {});

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('Cannot reach');
  });
});

describe('ustvari_program', () => {
  const created = { program: { id: 'p1', name: 'Push', description: null, ownerId: 'u1', createdAt: 'x' } };

  it('posts only the name when there is no description', async () => {
    const { client, post } = fakeClient();
    post.mockResolvedValue(created);

    const result = await createProgram.call(client, { name: '  Push  ' });

    expect(post).toHaveBeenCalledWith('/api/programs', { name: 'Push' });
    expect(JSON.parse(textOf(result))).toEqual({ id: 'p1', name: 'Push', description: null });
  });

  it('posts name and description', async () => {
    const { client, post } = fakeClient();
    post.mockResolvedValue({ program: { ...created.program, description: 'Chest day' } });

    const result = await createProgram.call(client, { name: 'Push', description: 'Chest day' });

    expect(post).toHaveBeenCalledWith('/api/programs', { name: 'Push', description: 'Chest day' });
    expect(JSON.parse(textOf(result)).description).toBe('Chest day');
  });

  it.each([
    ['empty name', { name: '   ' }],
    ['name too long', { name: 'a'.repeat(201) }],
    ['unknown field', { name: 'Push', days: [] }],
    ['missing name', {}],
  ])('rejects %s before calling the API', async (_label, input) => {
    const { client, post } = fakeClient();

    const result = await createProgram.call(client, input);

    expect(result.isError).toBe(true);
    expect(post).not.toHaveBeenCalled();
  });

  it('returns an API error as an error result', async () => {
    const { client, post } = fakeClient();
    post.mockRejectedValue(new ApiError('API error 400: Invalid program details (name: Too small)'));

    const result = await createProgram.call(client, { name: 'Push' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('Invalid program details');
  });

  it('does not crash on an unexpected error', async () => {
    const { client, post } = fakeClient();
    post.mockRejectedValue(new Error('boom with secret'));

    const result = await createProgram.call(client, { name: 'Push' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).not.toContain('secret');
  });
});

describe('registerTool with Zod 4 schemas', () => {
  async function connect(fetchMock: typeof fetch) {
    const server = new McpServer({ name: 'gymtracker-test', version: '0.0.0' });
    registerTools(server, createApiClient({ baseUrl: 'http://api.test', email: 'agent@example.test', password: 'pw', fetch: fetchMock }));
    const client = new Client({ name: 'test-client', version: '0.0.0' });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
    return client;
  }
  const login = () => new Response(JSON.stringify({ accessToken: 't' }), { status: 200 });

  it('lists the three tools with JSON schemas and annotations', async () => {
    const client = await connect(vi.fn<typeof fetch>());

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual(['isci_vaje', 'povzetek_treningov', 'ustvari_program']);
    const search = tools.find((tool) => tool.name === 'isci_vaje');
    expect(Object.keys(search?.inputSchema.properties ?? {}).sort()).toEqual(['equipment', 'muscleGroup', 'search']);
    expect(search?.annotations?.readOnlyHint).toBe(true);
    const create = tools.find((tool) => tool.name === 'ustvari_program');
    expect(create?.inputSchema.required).toEqual(['name']);
    expect(create?.annotations?.readOnlyHint).toBe(false);
  });

  it('calls a tool end to end', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock.mockResolvedValueOnce(login()).mockResolvedValueOnce(new Response(JSON.stringify({ exercises: [squat] }), { status: 200 }));
    const client = await connect(fetchMock);

    const result = await client.callTool({ name: 'isci_vaje', arguments: { search: 'squat' } });

    expect(result.isError).toBeFalsy();
    expect(String(fetchMock.mock.calls[1][0])).toBe('http://api.test/api/exercises?search=squat');
    expect(JSON.parse(textOf(result as { content: unknown }))).toEqual([squat]);
  });

  it('calls a tool with an empty schema', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock.mockResolvedValueOnce(login()).mockResolvedValueOnce(new Response(JSON.stringify({ totalCompleted: 0, weeks: [] }), { status: 200 }));
    const client = await connect(fetchMock);

    const result = await client.callTool({ name: 'povzetek_treningov', arguments: {} });

    expect(result.isError).toBeFalsy();
    expect(String(fetchMock.mock.calls[1][0])).toBe('http://api.test/api/progress/summary');
  });

  it('returns invalid input as an error result without calling the API', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = await connect(fetchMock);

    const result = await client.callTool({ name: 'isci_vaje', arguments: { search: 'a'.repeat(51) } });

    expect(result.isError).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns an API error as an error result', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Invalid program details', fields: { name: ['Too small'] } }), { status: 400 }));
    const client = await connect(fetchMock);

    const result = await client.callTool({ name: 'ustvari_program', arguments: { name: 'Push' } });

    expect(result.isError).toBe(true);
    expect(textOf(result as { content: unknown })).toContain('API error 400: Invalid program details');
  });
});
