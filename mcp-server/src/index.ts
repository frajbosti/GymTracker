import { readFile } from 'node:fs/promises';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createApiClient } from './client.js';
import { registerTools } from './tools.js';

// stdout belongs to the MCP protocol: log only with console.error.
const environment = z.object({
  GYMTRACKER_API_URL: z.url(),
  GYMTRACKER_EMAIL: z.string().min(1),
  GYMTRACKER_PASSWORD: z.string().min(1),
});
const dataModel = new URL('../../docs/03-podatkovni-model.md', import.meta.url);

async function main() {
  const config = environment.safeParse(process.env);
  if (!config.success) {
    // Name the variables only; never print their values.
    const names = [...new Set(config.error.issues.map((issue) => String(issue.path[0])))].join(', ');
    console.error(`GymTracker MCP server: missing or invalid environment variables: ${names}`);
    process.exit(1);
  }

  const client = createApiClient({
    baseUrl: config.data.GYMTRACKER_API_URL,
    email: config.data.GYMTRACKER_EMAIL,
    password: config.data.GYMTRACKER_PASSWORD,
  });
  const server = new McpServer({ name: 'gymtracker', version: '0.1.0' });
  registerTools(server, client);
  server.registerResource(
    'podatkovni-model',
    'gymtracker://podatkovni-model',
    { title: 'GymTracker data model', description: 'Description of the GymTracker data model (docs/03-podatkovni-model.md)', mimeType: 'text/markdown' },
    async (uri) => {
      let text: string;
      try {
        text = await readFile(dataModel, 'utf8');
      } catch {
        throw new Error('The data model document docs/03-podatkovni-model.md could not be read');
      }
      return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text }] };
    },
  );
  await server.connect(new StdioServerTransport());
}

main().catch((error) => {
  console.error('GymTracker MCP server failed to start:', error instanceof Error ? error.message : error);
  process.exit(1);
});
