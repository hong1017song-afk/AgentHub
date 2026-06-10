import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

async function apiGet(path: string) {
  const res = await fetch(`${BACKEND_URL}/api/v1${path}`);
  return res.json();
}

async function apiPost(path: string, body: unknown) {
  const res = await fetch(`${BACKEND_URL}/api/v1${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function apiPatch(path: string, body: unknown) {
  const res = await fetch(`${BACKEND_URL}/api/v1${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

const tools: Tool[] = [
  {
    name: 'list_projects',
    description: '列出所有项目',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['active', 'archived'] } } },
  },
  {
    name: 'get_project_context',
    description: '获取项目完整上下文（模块、接口、数据模型、任务、决策等）',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'get_api_contracts',
    description: '查询项目的 API 契约',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'get_data_models',
    description: '查询项目的数据模型',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'get_tasks',
    description: '查询项目的任务列表',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        phase: { type: 'number' },
        status: { type: 'string' },
        agent_type: { type: 'string' },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_decisions',
    description: '查询项目的技术决策',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'get_open_issues',
    description: '查询项目的遗留问题',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'get_snapshot',
    description: '获取项目最新的压缩上下文快照',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
  {
    name: 'search_context',
    description: '全文搜索项目上下文',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string' },
        project_id: { type: 'string' },
        type: { type: 'string', enum: ['contract', 'entity', 'decision', 'task', 'all'] },
      },
      required: ['q'],
    },
  },
  {
    name: 'write_changes',
    description: '写入变更摘要（文件变更、API 契约、决策等）',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        agent_id: { type: 'string' },
        changes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              file_path: { type: 'string' },
              change_type: { type: 'string', enum: ['created', 'modified', 'deleted'] },
              module_id: { type: 'string' },
              description: { type: 'string' },
            },
            required: ['file_path', 'change_type'],
          },
        },
        summary: { type: 'string' },
        new_api_contracts: { type: 'array', items: { type: 'object' } },
        technical_decisions: { type: 'array', items: { type: 'object' } },
        open_issues: { type: 'array', items: { type: 'object' } },
        next_agent_must_know: { type: 'string' },
      },
      required: ['project_id', 'agent_id', 'changes'],
    },
  },
  {
    name: 'update_task_status',
    description: '更新任务状态',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        task_id: { type: 'string' },
        status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'] },
      },
      required: ['project_id', 'task_id', 'status'],
    },
  },
  {
    name: 'register_agent',
    description: '注册一个新的 Coding Agent',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        type: { type: 'string', enum: ['cursor', 'codex', 'claude-code', 'antigravity', 'custom'] },
        description: { type: 'string' },
      },
      required: ['name', 'type'],
    },
  },
  {
    name: 'generate_snapshot',
    description: '生成新的 Project Context Snapshot',
    inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: ['project_id'] },
  },
];

const server = new Server(
  { name: 'agent-hub-mcp', version: '0.1.0' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const a = args as Record<string, unknown>;

  try {
    switch (name) {
      case 'list_projects': {
        const result = await apiGet(`/projects${a.status ? `?status=${a.status}` : ''}`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_project_context': {
        const result = await apiGet(`/projects/${a.project_id}/context`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_api_contracts': {
        const result = await apiGet(`/projects/${a.project_id}/api-contracts`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_data_models': {
        const result = await apiGet(`/projects/${a.project_id}/data-models`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_tasks': {
        const params = new URLSearchParams();
        if (a.phase) params.set('phase', String(a.phase));
        if (a.status) params.set('status', String(a.status));
        if (a.agent_type) params.set('agent_type', String(a.agent_type));
        const qs = params.toString();
        const result = await apiGet(`/projects/${a.project_id}/tasks${qs ? `?${qs}` : ''}`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_decisions': {
        const result = await apiGet(`/projects/${a.project_id}/decisions`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_open_issues': {
        const result = await apiGet(`/projects/${a.project_id}/issues`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_snapshot': {
        const result = await apiGet(`/projects/${a.project_id}/snapshots/latest`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'generate_snapshot': {
        const result = await apiPost(`/projects/${a.project_id}/snapshots`, {});
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'search_context': {
        const params = new URLSearchParams({ q: String(a.q) });
        if (a.project_id) params.set('project_id', String(a.project_id));
        if (a.type) params.set('type', String(a.type));
        const result = await apiGet(`/search?${params.toString()}`);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'write_changes': {
        const body: Record<string, unknown> = {
          agent_id: a.agent_id,
          changes: a.changes,
          summary: a.summary,
        };
        if (a.new_api_contracts) body.new_api_contracts = a.new_api_contracts;
        if (a.technical_decisions) body.technical_decisions = a.technical_decisions;
        if (a.open_issues) body.open_issues = a.open_issues;
        if (a.next_agent_must_know) body.next_agent_must_know = a.next_agent_must_know;
        const result = await apiPost(`/projects/${a.project_id}/context/changes`, body);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'update_task_status': {
        const result = await apiPatch(`/projects/${a.project_id}/tasks/${a.task_id}`, { status: a.status });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'register_agent': {
        const result = await apiPost('/agents', { name: a.name, type: a.type, description: a.description || '' });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (e) {
    return { content: [{ type: 'text', text: String(e) }], isError: true };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);

const port = parseInt(process.env.MCP_PORT || '3002', 10);
console.log(`MCP Server running on stdio (HTTP fallback port ${port})`);
