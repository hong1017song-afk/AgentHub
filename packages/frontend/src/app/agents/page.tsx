'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/CopyButton';

interface Agent {
  id: string;
  name: string;
  type: string;
  description: string;
  created_at: string;
}

interface AgentActivity {
  total_runs: number;
  last_active_at: string;
  project_count: number;
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activity, setActivity] = useState<Record<string, AgentActivity>>({});
  const [loading, setLoading] = useState(true);
  const [apiBase, setApiBase] = useState('');

  useEffect(() => {
    setApiBase(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1');
    api.get<{ agents: Agent[]; activity: Record<string, AgentActivity> }>('/agents')
      .then((d) => {
        setAgents(d.agents || []);
        setActivity(d.activity || {});
      })
      .catch((e) => console.error('Failed to load agents', e))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;
  }

  const getTypeLabel = (type: string) => {
    const map: Record<string, string> = {
      cursor: 'Cursor',
      codex: 'Codex',
      'claude-code': 'Claude Code',
      antigravity: 'Antigravity',
      custom: '自定义',
    };
    return map[type] || type;
  };

  const getExampleCurl = (agentId: string) => {
    return `curl -X POST ${apiBase}/projects/{project_id}/context/changes \\
  -H "Content-Type: application/json" \\
  -d '{"agent_id":"${agentId}","summary":"简短描述","changes":[{"file_path":"文件路径","change_type":"modified","description":"做了什么"}]}'`;
  };

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold">智能体</h1>
        <p className="text-text-secondary mt-1">已接入的 AI Coding Agent</p>
      </div>

      {agents.filter(a => activity[a.id] && activity[a.id].total_runs > 0).length === 0 ? (
        <div className="card p-8 text-center text-text-secondary">
          暂无已接入且有运行记录的智能体。请通过 MCP Server 或后端 API 写入变更后，它们将在此显示。
        </div>
      ) : (
        <div className="grid gap-4">
          {agents.filter(a => activity[a.id] && activity[a.id].total_runs > 0).map((a) => {
            const stats = activity[a.id];
            return (
              <div key={a.id} className="card p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-lg text-text-primary">{a.name}</span>
                      <span className="badge badge-active">{getTypeLabel(a.type)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-xs text-text-tertiary bg-white/[0.04] px-1.5 py-0.5 rounded font-mono">
                        {a.id}
                      </code>
                      <CopyButton text={a.id} label="复制 ID" />
                    </div>
                    <p className="text-sm text-text-secondary mt-2">{a.description || '无描述'}</p>
                    <p className="text-xs text-text-tertiary mt-1">
                      接入时间: {new Date(a.created_at).toLocaleString('zh-CN')}
                    </p>
                  </div>
                  <div className="text-right bg-white/[0.02] border border-border-subtle p-3 rounded-md min-w-[140px]">
                    <p className="text-xs text-text-secondary mb-2 uppercase tracking-wider">活动统计</p>
                    <div className="space-y-1 text-sm">
                      <p className="flex justify-between">
                        <span className="text-text-tertiary">总运行次数</span>
                        <span className="font-medium">{stats?.total_runs || 0}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-text-tertiary">覆盖项目数</span>
                        <span className="font-medium">{stats?.project_count || 0}</span>
                      </p>
                      <p className="text-xs text-text-tertiary mt-2 pt-2 border-t border-border-subtle">
                        {stats?.last_active_at ? new Date(stats.last_active_at).toLocaleString('zh-CN') : '无活动记录'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border-subtle pt-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-text-secondary">写入变更 API 示例</span>
                    <CopyButton text={getExampleCurl(a.id)} label="复制 curl 命令" />
                  </div>
                  <div className="code-block">
                    {getExampleCurl(a.id)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
