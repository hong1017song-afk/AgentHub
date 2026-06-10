const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
const API_HOST = API_BASE.replace(/\/api\/v1\/?$/, '');

export function generateProjectPrompt(projectName: string, projectId: string): string {
  return `当前项目使用 AgentHub 管理开发上下文。AgentHub API 运行在 ${API_HOST}。

工作流程：
1. 任务开始前，查询项目上下文:
   curl ${API_BASE}/projects/${projectId}/context

2. 查看 API 契约:
   curl ${API_BASE}/projects/${projectId}/api-contracts

3. 查看待办任务:
   curl "${API_BASE}/projects/${projectId}/tasks?status=pending"

4. 查看技术决策:
   curl ${API_BASE}/projects/${projectId}/decisions

5. 任务完成后，必须写入变更:
   curl -X POST ${API_BASE}/projects/${projectId}/context/changes \\
     -H "Content-Type: application/json" \\
     -d '{"agent_id":"agent-codex","summary":"简短描述完成了什么","changes":[{"file_path":"文件路径","change_type":"created或modified","description":"做了什么"}]}'

6. 更新任务状态:
   curl -X PATCH ${API_BASE}/projects/${projectId}/tasks/{task_id} \\
     -H "Content-Type: application/json" \\
     -d '{"status":"completed"}'

可用 Agent ID: agent-cursor / agent-codex / agent-claude-code / agent-antigravity
项目: ${projectName}
项目 ID: ${projectId}`;
}

export { API_BASE, API_HOST };
