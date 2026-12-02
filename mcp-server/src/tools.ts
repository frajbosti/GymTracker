import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult, ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { ApiError, type ApiClient } from './client.js';

type Tool = {
  name: string;
  config: { description: string; inputSchema: z.ZodObject; annotations: ToolAnnotations };
  call(client: ApiClient, input: unknown): Promise<CallToolResult>;
};

const text = (message: string, isError = false): CallToolResult => ({
  content: [{ type: 'text', text: message }],
  ...(isError ? { isError: true } : {}),
});
const asJson = (value: unknown) => text(JSON.stringify(value, null, 2));
const unexpected = () => new ApiError('Unexpected response from GymTracker API');

function defineTool<S extends z.ZodObject>(
  name: string,
  config: { description: string; inputSchema: S; annotations: ToolAnnotations },
  run: (client: ApiClient, args: z.output<S>) => Promise<CallToolResult>,
): Tool {
  return {
    name,
    config,
    async call(client, input) {
      const args = config.inputSchema.safeParse(input);
      if (!args.success) return text(`Invalid input:\n${z.prettifyError(args.error)}`, true);
      try {
        return await run(client, args.data);
      } catch (error) {
        if (error instanceof ApiError) return text(error.message, true);
        return text('Unexpected error while calling GymTracker API', true);
      }
    },
  };
}

const exerciseList = z.object({
  exercises: z.array(z.object({ id: z.string(), name: z.string(), muscleGroup: z.string(), equipment: z.string() })),
});
const createdProgram = z.object({
  program: z.object({ id: z.string(), name: z.string(), description: z.string().nullable() }),
});

export const searchExercises = defineTool(
  'isci_vaje',
  {
    description: 'Search the GymTracker exercise catalog. All filters are optional; without filters every active exercise is returned.',
    inputSchema: z.strictObject({
      search: z.string().max(50).optional().describe('Part of the exercise name (case-insensitive, at most 50 characters)'),
      muscleGroup: z.string().optional().describe('Exact muscle group, e.g. "Legs"'),
      equipment: z.string().optional().describe('Exact equipment, e.g. "Barbell"'),
    }),
    annotations: { readOnlyHint: true },
  },
  async (client, args) => {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(args)) if (value) query.set(name, value);
    const data = exerciseList.safeParse(await client.get(`/api/exercises${query.size ? `?${query}` : ''}`));
    if (!data.success) throw unexpected();
    return data.data.exercises.length ? asJson(data.data.exercises) : text('No exercises found');
  },
);

export const trainingSummary = defineTool(
  'povzetek_treningov',
  {
    description: 'Read the logged-in user\'s training summary: total completed workouts and completed workouts per week.',
    inputSchema: z.strictObject({}),
    annotations: { readOnlyHint: true },
  },
  async (client) => asJson(await client.get('/api/progress/summary')),
);

export const createProgram = defineTool(
  'ustvari_program',
  {
    description: 'Create a new EMPTY workout program (name and optional description only, no days or exercises) for the logged-in user.',
    inputSchema: z.strictObject({
      name: z.string().trim().min(1).max(200).describe('Program name'),
      description: z.string().trim().max(5000).optional().describe('Optional description'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false },
  },
  async (client, { name, description }) => {
    const data = createdProgram.safeParse(await client.post('/api/programs', description === undefined ? { name } : { name, description }));
    if (!data.success) throw unexpected();
    const { id, name: createdName, description: createdDescription } = data.data.program;
    return asJson({ id, name: createdName, description: createdDescription });
  },
);

export const tools: Tool[] = [searchExercises, trainingSummary, createProgram];

export function registerTools(server: McpServer, client: ApiClient) {
  for (const tool of tools) server.registerTool(tool.name, tool.config, (args) => tool.call(client, args));
}
