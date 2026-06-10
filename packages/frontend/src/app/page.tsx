'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { generateProjectPrompt } from '@/lib/prompt-template';
import { CopyButton } from '@/components/CopyButton';

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  updated_at: string;
}

interface Agent {
  id: string;
  name: string;
  type: string;
}

interface Task {
  id: string;
  project_id: string;
  title: string;
  status: string;
  priority: string;
}

interface AgentRun {
  id: string;
  agent_id: string;
  summary: string;
  started_at: string;
  status: string;
}

interface ContextData {
  tasks: Task[];
  recent_runs: AgentRun[];
}

export default function OverviewPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tasks, setTasks] = useState<(Task & { project_name: string })[]>([]);
  const [recentRuns, setRecentRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const pData = await api.get<{ projects: Project[] }>('/projects');
        const aData = await api.get<{ agents: Agent[] }>('/agents');
        
        setProjects(pData.projects || []);
        setAgents(aData.agents || []);

        const activeProjects = (pData.projects || []).filter(p => p.status === 'active');
        
        const allTasks: (Task & { project_name: string })[] = [];
        const allRuns: AgentRun[] = [];

        for (const p of activeProjects) {
          try {
            const ctx = await api.get<ContextData>(`/projects/${p.id}/context`);
            if (ctx.tasks) {
              const pendingHigh = ctx.tasks
                .filter(t => t.status === 'pending' && t.priority === 'high')
                .map(t => ({ ...t, project_name: p.name }));
              allTasks.push(...pendingHigh);
            }
            if (ctx.recent_runs) {
              allRuns.push(...ctx.recent_runs);
            }
          } catch (e) {
            console.error(`Failed to load context for project ${p.id}`, e);
          }
        }

        allRuns.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

        setTasks(allTasks.slice(0, 5));
        setRecentRuns(allRuns.slice(0, 5));
      } catch (e) {
        console.error('Failed to load overview data', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;
  }

  const activeProjects = projects.filter(p => p.status === 'active');
  const archivedProjects = projects.filter(p => p.status === 'archived');

  return (
    <div className="max-w-5xl space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-sm text-text-secondary">项目总数</p>
          <p className="text-3xl font-semibold mt-2">{projects.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-secondary">活跃项目</p>
          <p className="text-3xl font-semibold mt-2 text-status-green">{activeProjects.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-secondary">归档项目</p>
          <p className="text-3xl font-semibold mt-2 text-text-tertiary">{archivedProjects.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-secondary">已接入智能体</p>
          <p className="text-3xl font-semibold mt-2 text-accent">{agents.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Recent Projects */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border-default pb-2">
            <h2 className="text-lg font-medium">最近活跃项目</h2>
            <Link href="/projects" className="btn-ghost">全部项目</Link>
          </div>
          <div className="grid gap-3">
            {activeProjects.length === 0 ? (
              <div className="card p-6 text-center">
                <p className="text-sm text-text-secondary mb-3">暂无活跃项目</p>
                <Link href="/projects" className="btn-primary">创建项目</Link>
              </div>
            ) : (
              activeProjects.slice(0, 5).map(p => (
                <div key={p.id} className="card p-4 hover:border-text-tertiary transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <Link href={`/projects/${p.id}`} className="font-medium text-accent hover:underline">
                        {p.name}
                      </Link>
                      <p className="text-sm text-text-secondary mt-1">{p.description || '无描述'}</p>
                      <p className="text-xs text-text-tertiary mt-2">更新于: {new Date(p.updated_at).toLocaleString('zh-CN')}</p>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <Link href={`/projects/${p.id}`} className="btn-secondary">
                        进入工作台
                      </Link>
                      <CopyButton 
                        text={generateProjectPrompt(p.name, p.id)} 
                        label="复制提示词" 
                        className="w-full bg-surface border border-border-default hover:bg-white/[0.04]"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Tasks and Agents */}
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-lg font-medium border-b border-border-default pb-2">高优先级待办任务</h2>
            <div className="grid gap-2">
              {tasks.length === 0 ? (
                <p className="text-sm text-text-secondary py-2">暂无高优先级待办任务</p>
              ) : (
                tasks.map(t => (
                  <div key={t.id} className="card p-3 flex justify-between items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{t.title}</span>
                        <span className="badge badge-high">高优</span>
                        <span className="badge badge-pending">待办</span>
                      </div>
                      <p className="text-xs text-text-secondary mt-1">项目: {t.project_name}</p>
                    </div>
                    <Link href={`/projects/${t.project_id}`} className="btn-ghost text-xs">查看</Link>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-medium border-b border-border-default pb-2">最近 Agent 活动</h2>
            <div className="grid gap-2">
              {recentRuns.length === 0 ? (
                <p className="text-sm text-text-secondary py-2">暂无近期活动</p>
              ) : (
                recentRuns.map(r => (
                  <div key={r.id} className="card p-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{r.agent_id}</span>
                      <span className="text-xs text-text-tertiary">
                        {new Date(r.started_at).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1 truncate" title={r.summary}>
                      {r.summary || '无活动总结'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
