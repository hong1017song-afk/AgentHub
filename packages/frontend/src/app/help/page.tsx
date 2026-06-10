'use client';

import { useState, useEffect } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { generateProjectPrompt } from '@/lib/prompt-template';

export default function HelpPage() {
  const [apiBase, setApiBase] = useState('');
  const [activeRuleTab, setActiveRuleTab] = useState<'cursor' | 'claude-code' | 'codex'>('cursor');

  useEffect(() => {
    setApiBase(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1');
  }, []);

  const mcpConfigJson = `{
  "mcpServers": {
    "agent-hub": {
      "command": "npx",
      "args": ["tsx", "/ABSOLUTE/PATH/TO/packages/mcp-server/src/server.ts"],
      "env": {
        "BACKEND_URL": "http://localhost:3001"
      }
    }
  }
}`;

  const taskTemplates = [
    { title: '查询项目上下文', curl: `curl ${apiBase}/projects/{project_id}/context` },
    { title: '查看 API 契约', curl: `curl ${apiBase}/projects/{project_id}/api-contracts` },
    { title: '查看待办任务', curl: `curl "${apiBase}/projects/{project_id}/tasks?status=pending"` },
    { title: '查看技术决策', curl: `curl ${apiBase}/projects/{project_id}/decisions` },
    { 
      title: '写入变更', 
      curl: `curl -X POST ${apiBase}/projects/{project_id}/context/changes \\
  -H "Content-Type: application/json" \\
  -d '{"agent_id":"{agent_id}","summary":"简短描述","changes":[{"file_path":"文件路径","change_type":"modified","description":"做了什么"}]}'`
    },
    { 
      title: '更新任务状态', 
      curl: `curl -X PATCH ${apiBase}/projects/{project_id}/tasks/{task_id} \\
  -H "Content-Type: application/json" \\
  -d '{"status":"completed"}'`
    },
    { title: '生成快照', curl: `curl -X POST ${apiBase}/projects/{project_id}/snapshots` },
    { title: '查看最新快照', curl: `curl ${apiBase}/projects/{project_id}/snapshots/latest` },
  ];

  const rulesTemplates = {
    cursor: {
      name: 'Cursor',
      file: '.cursorrules',
      content: `# AgentHub 上下文规则

在每次编码任务前后，你必须通过 AgentHub API 读写项目上下文。

## 任务前
curl ${apiBase}/projects/{project_id}/context

## 任务后
curl -X POST ${apiBase}/projects/{project_id}/context/changes \\
  -H "Content-Type: application/json" \\
  -d '{ "agent_id": "agent-cursor", "summary": "简短描述" }'`
    },
    'claude-code': {
      name: 'Claude Code',
      file: 'CLAUDE.md',
      content: `# AgentHub 上下文规则

## 任务前
curl ${apiBase}/projects/{project_id}/context

## 任务后
curl -X POST ${apiBase}/projects/{project_id}/context/changes \\
  -H "Content-Type: application/json" \\
  -d '{"agent_id":"agent-claude-code","summary":"简述","changes":[]}'`
    },
    codex: {
      name: 'Codex / Antigravity',
      file: 'AGENTS.md',
      content: `# AgentHub 协作规则

当前项目使用 AgentHub 管理多 Agent 协作上下文。

## 任务前（必须）
查询项目上下文：
curl ${apiBase}/projects/{project_id}/context

## 任务后（必须）
将变更写入 AgentHub：
curl -X POST ${apiBase}/projects/{project_id}/context/changes \\
  -H "Content-Type: application/json" \\
  -d '{ "agent_id": "agent-codex", "summary": "简述完成了什么", "changes": [] }'`
    }
  };

  return (
    <div className="max-w-4xl space-y-8 animate-fade-in pb-12">
      <div>
        <h1 className="text-2xl font-semibold">使用帮助</h1>
        <p className="text-text-secondary mt-1">AgentHub 操作手册与配置参考</p>
      </div>

      {/* MCP Configuration */}
      <section className="card p-5 space-y-3">
        <h2 className="text-lg font-medium">MCP Server 配置</h2>
        <p className="text-sm text-text-secondary">供 Cursor、Claude 等支持 MCP 的智能体使用。请将路径替换为实际的 mcp-server 目录绝对路径。</p>
        <div className="relative">
          <div className="absolute top-2 right-2">
            <CopyButton text={mcpConfigJson} />
          </div>
          <div className="code-block">{mcpConfigJson}</div>
        </div>
      </section>

      {/* Common Process */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-medium">常见流程</h2>
        <div className="space-y-3">
          <details className="bg-white/[0.02] border border-border-subtle rounded-md p-3 group">
            <summary className="text-sm font-medium cursor-pointer list-none flex justify-between items-center text-text-primary group-open:text-accent group-open:mb-3">
              1. 新项目接入
              <span className="text-text-tertiary transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="text-sm text-text-secondary space-y-2 pl-2 border-l-2 border-border-default ml-1">
              <p>1. 在项目管理页创建新项目，获得 <code>project_id</code>。</p>
              <p>2. 根据使用的 Agent，在项目根目录配置 <code>.cursorrules</code> 或 <code>CLAUDE.md</code>。</p>
              <p>3. (可选) 给 Agent 发送项目协作提示词，让其理解工作流。</p>
            </div>
          </details>

          <details className="bg-white/[0.02] border border-border-subtle rounded-md p-3 group">
            <summary className="text-sm font-medium cursor-pointer list-none flex justify-between items-center text-text-primary group-open:text-accent group-open:mb-3">
              2. 任务开始前准备
              <span className="text-text-tertiary transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="text-sm text-text-secondary space-y-2 pl-2 border-l-2 border-border-default ml-1">
              <p>Agent 在执行任何复杂编码任务前，应首先请求 <code>/projects/&#123;id&#125;/context</code> 了解当前项目模块和最近变更。</p>
              <p>同时可以通过 <code>/tasks?status=pending</code> 确认自己需要完成的高优先级事项。</p>
            </div>
          </details>

          <details className="bg-white/[0.02] border border-border-subtle rounded-md p-3 group">
            <summary className="text-sm font-medium cursor-pointer list-none flex justify-between items-center text-text-primary group-open:text-accent group-open:mb-3">
              3. 任务完成后处理
              <span className="text-text-tertiary transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="text-sm text-text-secondary space-y-2 pl-2 border-l-2 border-border-default ml-1">
              <p>这是<strong>最关键的一步</strong>。Agent 必须将修改的文件路径和变更说明通过 <code>POST /context/changes</code> 写入 AgentHub。</p>
              <p>如果有对应的任务 ID，还需要使用 <code>PATCH /tasks/&#123;task_id&#125;</code> 更新任务状态为 completed。</p>
            </div>
          </details>

          <details className="bg-white/[0.02] border border-border-subtle rounded-md p-3 group">
            <summary className="text-sm font-medium cursor-pointer list-none flex justify-between items-center text-text-primary group-open:text-accent group-open:mb-3">
              4. 生成上下文快照
              <span className="text-text-tertiary transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="text-sm text-text-secondary space-y-2 pl-2 border-l-2 border-border-default ml-1">
              <p>阶段性工作完成或重大重构前，在项目详情的「快照」Tab 或通过 API 触发生成。这会将当前项目的所有上下文（模块、API、表结构、未解决问题）压缩为一个 Markdown，方便新 Agent 快速加载。</p>
            </div>
          </details>

          <details className="bg-white/[0.02] border border-border-subtle rounded-md p-3 group">
            <summary className="text-sm font-medium cursor-pointer list-none flex justify-between items-center text-text-primary group-open:text-accent group-open:mb-3">
              5. 排查后端未连接
              <span className="text-text-tertiary transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="text-sm text-text-secondary space-y-2 pl-2 border-l-2 border-border-default ml-1">
              <p>确保在终端运行了 <code>npm run dev -w packages/backend</code>。</p>
              <p>检查 API_URL 环境变量配置是否为 <code>http://localhost:3001/api/v1</code>。</p>
            </div>
          </details>
        </div>
      </section>

      {/* Agent Prompts */}
      <section className="card p-5 space-y-3">
        <h2 className="text-lg font-medium">Agent 协作提示词模板</h2>
        <p className="text-sm text-text-secondary">发送给首次接入的 Agent，帮助其理解 AgentHub 工作流。推荐使用项目管理页的「复制提示词」按钮，会自动填入真实项目名和 ID。</p>
        <div className="relative mt-2">
          <div className="absolute top-2 right-2">
            <CopyButton text={generateProjectPrompt('{project_name}', '{project_id}')} />
          </div>
          <div className="code-block">
            {generateProjectPrompt('{project_name}', '{project_id}')}
          </div>
        </div>
      </section>

      {/* Rules Templates */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-medium">Rules 文件模板</h2>
        <p className="text-sm text-text-secondary">保存为项目根目录的规则文件，强制本地运行的 Agent 遵循同步流程。</p>
        
        <div className="border border-border-default rounded-md overflow-hidden">
          <div className="flex border-b border-border-default bg-white/[0.02]">
            {(Object.keys(rulesTemplates) as Array<keyof typeof rulesTemplates>).map((key) => (
              <button
                key={key}
                onClick={() => setActiveRuleTab(key)}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  activeRuleTab === key 
                    ? 'text-accent border-b-2 border-accent bg-white/[0.04]' 
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.02]'
                }`}
              >
                {rulesTemplates[key].name} ({rulesTemplates[key].file})
              </button>
            ))}
          </div>
          <div className="relative bg-base p-4">
            <div className="absolute top-4 right-4">
              <CopyButton text={rulesTemplates[activeRuleTab].content} />
            </div>
            <pre className="text-sm font-mono text-text-secondary whitespace-pre-wrap">
              {rulesTemplates[activeRuleTab].content}
            </pre>
          </div>
        </div>
      </section>

      {/* REST API Templates */}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-medium">REST API curl 模板</h2>
        <p className="text-sm text-text-secondary">手动调用或配置自定义脚本时的接口参考。</p>
        
        <div className="grid gap-3">
          {taskTemplates.map((t, i) => (
            <div key={i} className="border border-border-subtle rounded-md">
              <div className="flex justify-between items-center px-4 py-2 border-b border-border-subtle bg-white/[0.02]">
                <span className="font-medium text-sm text-text-primary">{t.title}</span>
                <CopyButton text={t.curl} label="复制" />
              </div>
              <div className="p-3 bg-base overflow-x-auto">
                <pre className="text-xs font-mono text-text-secondary whitespace-pre-wrap">{t.curl}</pre>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
