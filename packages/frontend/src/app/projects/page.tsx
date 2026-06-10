'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/CopyButton';
import { generateProjectPrompt } from '@/lib/prompt-template';

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  updated_at: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const load = () => {
    api.get<{ projects: Project[] }>('/projects')
      .then((d) => setProjects(d.projects || []))
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setIsSubmitting(true);
    try {
      await api.post('/projects', form);
      setForm({ name: '', description: '' });
      setFormVisible(false);
      load();
    } catch (e) {
      alert('创建失败: ' + String(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/projects/${id}`, { status });
      load();
    } catch (e) {
      alert('更新状态失败');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此项目吗？该操作不可恢复，所有关联数据将被清空。')) return;
    try {
      await api.delete(`/projects/${id}`);
      load();
    } catch (e) {
      alert('删除失败');
    }
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchSearch = q === '' || p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });
  }, [projects, statusFilter, searchQuery]);

  if (loading) {
    return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;
  }

  return (
    <div className="max-w-5xl space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">项目管理</h1>
          <p className="text-text-secondary mt-1">管理所有接入 AgentHub 的开发项目</p>
        </div>
        <button 
          onClick={() => setFormVisible(!formVisible)} 
          className="btn-primary"
        >
          {formVisible ? '取消' : '新建项目'}
        </button>
      </div>

      {formVisible && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-4 animate-fade-in border-accent">
          <h2 className="text-lg font-medium text-text-primary">创建新项目</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">项目名称 <span className="text-status-red">*</span></label>
              <input
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="例如: agent-hub"
                required
                autoFocus
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">项目描述</label>
              <input
                className="input-field"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="一句话描述项目的用途"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormVisible(false)} className="btn-secondary">取消</button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="card p-3 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-1 bg-white/[0.04] p-1 rounded-md border border-border-subtle">
          <button 
            onClick={() => setStatusFilter('all')} 
            className={`px-3 py-1 text-sm rounded transition-colors ${statusFilter === 'all' ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
          >全部</button>
          <button 
            onClick={() => setStatusFilter('active')} 
            className={`px-3 py-1 text-sm rounded transition-colors ${statusFilter === 'active' ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
          >活跃</button>
          <button 
            onClick={() => setStatusFilter('archived')} 
            className={`px-3 py-1 text-sm rounded transition-colors ${statusFilter === 'archived' ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
          >已归档</button>
        </div>
        
        <div className="w-full sm:w-64">
          <input 
            type="text" 
            placeholder="搜索项目..." 
            className="input-field py-1.5"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3">
        {filteredProjects.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-text-secondary text-sm">
              {projects.length === 0 ? '暂无项目，请点击右上角新建' : '没有找到匹配的项目'}
            </p>
          </div>
        ) : (
          filteredProjects.map((p) => (
            <div key={p.id} className="card card-hover p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-lg font-medium">
                  <Link href={`/projects/${p.id}`} className="hover:text-accent transition-colors">
                    {p.name}
                  </Link>
                  <span className={`badge ${p.status === 'active' ? 'badge-active' : 'badge-archived'}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-sm text-text-secondary line-clamp-1">{p.description || '无描述'}</p>
                <p className="text-xs text-text-tertiary">
                  ID: <span className="font-mono">{p.id}</span> · 更新于 {new Date(p.updated_at).toLocaleString('zh-CN')}
                </p>
              </div>
              
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <CopyButton text={generateProjectPrompt(p.name, p.id)} label="复制提示词" />
                <Link href={`/projects/${p.id}`} className="btn-secondary">
                  进入详情
                </Link>
                {p.status === 'active' ? (
                  <button onClick={() => handleUpdateStatus(p.id, 'archived')} className="btn-ghost text-status-yellow hover:text-status-yellow hover:bg-status-yellow/10">
                    归档
                  </button>
                ) : (
                  <button onClick={() => handleUpdateStatus(p.id, 'active')} className="btn-ghost text-status-green hover:text-status-green hover:bg-status-green/10">
                    恢复
                  </button>
                )}
                <button onClick={() => handleDelete(p.id)} className="btn-ghost text-status-red hover:text-status-red hover:bg-status-red/10">
                  删除
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
