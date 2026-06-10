'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/CopyButton';
import { generateProjectPrompt } from '@/lib/prompt-template';

interface TabModule { id: string; name: string; type: string; description: string; directories: string[]; }
interface TabContract { id: string; name: string; method: string; path: string; caller: string; version: string; }
interface TabEntity { id: string; name: string; description: string; }
interface TabRelation { id: string; source_entity_id: string; target_entity_id: string; relation_type: string; }
interface TabTask { id: string; title: string; phase: number; status: string; priority: string; }
interface TabDecision { id: string; title: string; description: string; reason: string; status: string; }
interface TabIssue { id: string; title: string; description: string; severity: string; }
interface TabFileChange { id: string; file_path: string; change_type: string; description: string; created_at: string; }
interface TabAgentRun { id: string; agent_id: string; status: string; summary: string; started_at: string; ended_at: string | null; }

const tabs = [
  { key: 'overview', label: '概览' },
  { key: 'context', label: '上下文' },
  { key: 'api', label: 'API 契约' },
  { key: 'models', label: '数据模型' },
  { key: 'tasks', label: '任务' },
  { key: 'decisions', label: '决策与问题' },
  { key: 'snapshot', label: '快照' },
];

export default function ProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Base project info for header
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ project: any }>(`/projects/${id}`)
      .then(d => setProject(d.project))
      .catch(e => console.error('Failed to load project base info', e))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;
  if (!project) return <div className="text-status-red text-sm">项目未找到或加载失败</div>;

  return (
    <div className="max-w-6xl space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border-default pb-4">
        <div>
          <Link href="/projects" className="text-sm text-text-secondary hover:text-text-primary inline-flex items-center gap-1 mb-2">
            <span>←</span> 返回项目列表
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-text-primary">{project.name}</h1>
            <span className={`badge ${project.status === 'active' ? 'badge-active' : 'badge-archived'}`}>
              {project.status}
            </span>
          </div>
          {project.description && <p className="text-sm text-text-secondary mt-1">{project.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <CopyButton 
            text={generateProjectPrompt(project.name, project.id)} 
            label="复制协作提示词" 
            className="border border-border-default bg-surface hover:bg-white/[0.04]"
          />
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-1 overflow-x-auto border-b border-border-subtle no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`tab-item whitespace-nowrap ${activeTab === tab.key ? 'tab-active' : 'tab-inactive'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content Rendering */}
      <div className="pt-2">
        {activeTab === 'overview' && <OverviewTab projectId={id as string} />}
        {activeTab === 'context' && <ContextTab projectId={id as string} />}
        {activeTab === 'api' && <ApiTab projectId={id as string} />}
        {activeTab === 'models' && <ModelsTab projectId={id as string} />}
        {activeTab === 'tasks' && <TasksTab projectId={id as string} />}
        {activeTab === 'decisions' && <DecisionsTab projectId={id as string} />}
        {activeTab === 'snapshot' && <SnapshotTab projectId={id as string} />}
      </div>
    </div>
  );
}

// --------------------------------------------------------
// Tabs Components
// --------------------------------------------------------

function OverviewTab({ projectId }: { projectId: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<any>(`/projects/${projectId}`)
      .then(setData).catch(console.error).finally(() => setLoading(false));
  }, [projectId]);

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;
  if (!data) return null;

  const { project, recent_runs, recent_changes } = data;
  const techStack = project.tech_stack || {};

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
      <div className="md:col-span-1 space-y-6">
        <div className="card p-5 space-y-4">
          <h3 className="font-medium text-sm text-text-secondary uppercase tracking-wider">基础信息</h3>
          <div>
            <p className="text-xs text-text-tertiary">更新时间</p>
            <p className="text-sm mt-0.5">{new Date(project.updated_at).toLocaleString('zh-CN')}</p>
          </div>
          <div>
            <p className="text-xs text-text-tertiary">当前阶段</p>
            <p className="text-sm mt-0.5">Phase {data.current_phase || 1}</p>
          </div>
          <div>
            <p className="text-xs text-text-tertiary mb-1.5">技术栈</p>
            {Object.keys(techStack).length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(techStack).map(([k, v]) => (
                  <span key={k} className="text-xs px-2 py-1 bg-white/[0.04] rounded-md border border-border-subtle">
                    <span className="text-text-secondary">{k}:</span> {v as string}
                  </span>
                ))}
              </div>
            ) : <p className="text-sm text-text-tertiary">未配置</p>}
          </div>
        </div>
      </div>

      <div className="md:col-span-2 space-y-6">
        <div className="space-y-3">
          <h3 className="font-medium text-sm text-text-secondary uppercase tracking-wider">最近 Agent 活动</h3>
          <div className="grid gap-2">
            {!recent_runs || recent_runs.length === 0 ? (
              <p className="text-sm text-text-tertiary py-2">暂无记录</p>
            ) : (
              (recent_runs as TabAgentRun[]).map(r => (
                <div key={r.id} className="card p-3 border-l-2 border-l-accent">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium text-sm text-text-primary">{r.agent_id}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-tertiary">{new Date(r.started_at).toLocaleString('zh-CN')}</span>
                      <span className={`badge ${r.status === 'completed' ? 'badge-completed' : r.status === 'started' ? 'badge-in_progress' : 'badge-cancelled'}`}>
                        {r.status === 'completed' ? '已完成' : r.status === 'started' ? '运行中' : '失败'}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-text-secondary">{r.summary || '无总结'}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-medium text-sm text-text-secondary uppercase tracking-wider">最近文件变更</h3>
          <div className="grid gap-2">
            {!recent_changes || recent_changes.length === 0 ? (
              <p className="text-sm text-text-tertiary py-2">暂无变更</p>
            ) : (
              (recent_changes as TabFileChange[]).map(fc => {
                const ctColors: Record<string, string> = { created: 'badge-active', modified: 'badge-pending', deleted: 'badge-cancelled' };
                const ctLabels: Record<string, string> = { created: '新增', modified: '修改', deleted: '删除' };
                return (
                  <div key={fc.id} className="card p-3 flex gap-3 items-start">
                    <span className={`badge shrink-0 mt-0.5 ${ctColors[fc.change_type] || 'badge-pending'}`}>
                      {ctLabels[fc.change_type] || fc.change_type}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-mono text-text-primary truncate">{fc.file_path}</p>
                      {fc.description && <p className="text-xs text-text-secondary mt-1">{fc.description}</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContextTab({ projectId }: { projectId: string }) {
  const [modules, setModules] = useState<TabModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'backend', description: '', directories: '' });

  const load = () => {
    api.get<{ modules: TabModule[] }>(`/projects/${projectId}/context`)
      .then(d => setModules(d.modules || [])).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/context/modules`, {
        ...form,
        directories: form.directories.split(',').map(s => s.trim()).filter(Boolean),
      });
      setForm({ name: '', type: 'backend', description: '', directories: '' });
      setFormVisible(false);
      load();
    } catch (e) { alert('添加失败'); }
  };

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">项目模块</h2>
        <button onClick={() => setFormVisible(!formVisible)} className="btn-secondary text-xs">添加模块</button>
      </div>

      {formVisible && (
        <form onSubmit={handleSubmit} className="card p-4 space-y-3 border-accent">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">模块名称</label>
              <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required autoFocus/>
            </div>
            <div>
              <label className="label">类型</label>
              <select className="input-field" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="frontend">前端</option><option value="backend">后端</option>
                <option value="database">数据库</option><option value="devops">运维</option><option value="fullstack">全栈</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">描述</label>
              <input className="input-field" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div className="col-span-2">
              <label className="label">关联目录 (逗号分隔)</label>
              <input className="input-field" value={form.directories} onChange={e => setForm({...form, directories: e.target.value})} placeholder="src/app, src/components" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormVisible(false)} className="btn-ghost">取消</button>
            <button type="submit" className="btn-primary text-xs">保存</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.length === 0 ? <p className="text-sm text-text-secondary">暂无模块配置</p> : 
          modules.map(m => (
            <div key={m.id} className="card p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-text-primary">{m.name}</h3>
                  <span className="text-xs text-text-tertiary uppercase tracking-wider">{m.type}</span>
                </div>
              </div>
              <p className="text-sm text-text-secondary">{m.description || '无描述'}</p>
              {m.directories && m.directories.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs text-text-tertiary mb-1">关联目录:</p>
                  <div className="flex flex-wrap gap-1">
                    {m.directories.map((dir, i) => (
                      <code key={i} className="text-xs bg-white/[0.04] px-1.5 py-0.5 rounded font-mono text-text-secondary border border-border-subtle">{dir}</code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        }
      </div>
    </div>
  );
}

function ApiTab({ projectId }: { projectId: string }) {
  const [contracts, setContracts] = useState<TabContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({ name: '', method: 'GET', path: '', caller: '' });

  const load = () => {
    api.get<{ contracts: TabContract[] }>(`/projects/${projectId}/api-contracts`)
      .then(d => setContracts(d.contracts || [])).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/api-contracts`, form);
      setForm({ name: '', method: 'GET', path: '', caller: '' });
      setFormVisible(false);
      load();
    } catch(e) { alert('添加失败'); }
  };

  const handleDelete = async (id: string) => {
    if(!confirm('确定删除此契约？')) return;
    await api.delete(`/projects/${projectId}/api-contracts/${id}`).catch(()=>alert('删除失败'));
    load();
  };

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">API 契约</h2>
        <button onClick={() => setFormVisible(!formVisible)} className="btn-secondary text-xs">新增契约</button>
      </div>

      {formVisible && (
        <form onSubmit={handleSubmit} className="card p-4 space-y-3 border-accent">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div><label className="label">接口名</label><input className="input-field" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} required/></div>
            <div><label className="label">Method</label><select className="input-field" value={form.method} onChange={e=>setForm({...form, method: e.target.value})}><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></div>
            <div className="md:col-span-2"><label className="label">Path</label><input className="input-field" value={form.path} onChange={e=>setForm({...form, path: e.target.value})} placeholder="/api/v1/..." required/></div>
            <div className="md:col-span-2"><label className="label">调用方</label><input className="input-field" value={form.caller} onChange={e=>setForm({...form, caller: e.target.value})}/></div>
          </div>
          <div className="flex justify-end gap-2"><button type="button" onClick={()=>setFormVisible(false)} className="btn-ghost">取消</button><button type="submit" className="btn-primary text-xs">保存</button></div>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="table-header">名称</th>
                <th className="table-header">Method</th>
                <th className="table-header">Path</th>
                <th className="table-header">调用方</th>
                <th className="table-header">操作</th>
              </tr>
            </thead>
            <tbody>
              {contracts.length === 0 ? <tr><td colSpan={5} className="table-cell text-center text-text-tertiary py-4">暂无数据</td></tr> : 
                contracts.map(c => {
                  const mbadge = c.method.toLowerCase();
                  return (
                    <tr key={c.id} className="table-row">
                      <td className="table-cell font-medium text-text-primary">{c.name}</td>
                      <td className="table-cell"><span className={`badge badge-method-${mbadge} font-mono`}>{c.method}</span></td>
                      <td className="table-cell font-mono text-xs text-text-secondary">{c.path}</td>
                      <td className="table-cell text-text-secondary">{c.caller || '-'}</td>
                      <td className="table-cell w-16">
                        <button onClick={()=>handleDelete(c.id)} className="text-status-red hover:underline text-xs">删除</button>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ModelsTab({ projectId }: { projectId: string }) {
  const [entities, setEntities] = useState<TabEntity[]>([]);
  const [relations, setRelations] = useState<TabRelation[]>([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = () => {
    api.get<{ entities: TabEntity[], relations: TabRelation[] }>(`/projects/${projectId}/data-models`)
      .then(d => { setEntities(d.entities||[]); setRelations(d.relations||[]); })
      .catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/data-models/entities`, form);
      setForm({ name: '', description: '' });
      setFormVisible(false);
      load();
    } catch(e) { alert('添加失败'); }
  };

  const handleDelete = async (id: string) => {
    if(!confirm('确定删除此实体？相关字段和关系也将被清理。')) return;
    await api.delete(`/projects/${projectId}/data-models/entities/${id}`).catch(()=>alert('删除失败'));
    load();
  };

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-medium">数据实体</h2>
          <button onClick={() => setFormVisible(!formVisible)} className="btn-secondary text-xs">新增实体</button>
        </div>

        {formVisible && (
          <form onSubmit={handleSubmit} className="card p-4 space-y-3 border-accent">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className="label">实体名</label><input className="input-field" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} required/></div>
              <div><label className="label">描述</label><input className="input-field" value={form.description} onChange={e=>setForm({...form, description: e.target.value})}/></div>
            </div>
            <div className="flex justify-end gap-2"><button type="button" onClick={()=>setFormVisible(false)} className="btn-ghost">取消</button><button type="submit" className="btn-primary text-xs">保存</button></div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {entities.length === 0 ? <p className="text-sm text-text-secondary">暂无数据实体</p> :
            entities.map(e => (
              <div key={e.id} className="card p-4 flex flex-col justify-between hover:border-border-default">
                <div>
                  <h3 className="font-mono text-sm font-medium text-text-primary bg-white/[0.04] inline-block px-2 py-0.5 rounded border border-border-subtle">{e.name}</h3>
                  <p className="text-sm text-text-secondary mt-2">{e.description || '无描述'}</p>
                </div>
                <div className="mt-4 text-right">
                  <button onClick={()=>handleDelete(e.id)} className="text-status-red hover:underline text-xs">删除</button>
                </div>
              </div>
            ))
          }
        </div>
      </div>

      {relations.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-border-default">
          <h2 className="text-lg font-medium">实体关系</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-left">
              <thead><tr><th className="table-header">源实体</th><th className="table-header">关系类型</th><th className="table-header">目标实体</th></tr></thead>
              <tbody>
                {relations.map(r => (
                  <tr key={r.id} className="table-row">
                    <td className="table-cell font-mono text-xs">{r.source_entity_id}</td>
                    <td className="table-cell text-text-tertiary">{r.relation_type}</td>
                    <td className="table-cell font-mono text-xs">{r.target_entity_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function TasksTab({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<TabTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', phase: '1', priority: 'medium', assigned_agent_type: '' });

  const load = () => {
    api.get<{ tasks: TabTask[] }>(`/projects/${projectId}/tasks`)
      .then(d => setTasks(d.tasks || [])).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/tasks`, { ...form, phase: parseInt(form.phase) });
      setForm({ title: '', description: '', phase: '1', priority: 'medium', assigned_agent_type: '' });
      setFormVisible(false);
      load();
    } catch(e) { alert('添加失败'); }
  };

  const handleStatus = async (id: string, status: string) => {
    await api.patch(`/projects/${projectId}/tasks/${id}`, { status }).catch(()=>alert('更新失败'));
    load();
  };

  const handleDelete = async (id: string) => {
    if(!confirm('确定删除此任务？')) return;
    await api.delete(`/projects/${projectId}/tasks/${id}`).catch(()=>alert('删除失败'));
    load();
  };

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;

  const filteredTasks = tasks.filter(t => filter === 'all' || t.status === filter);

  const statColors: Record<string, string> = { pending: 'badge-pending', in_progress: 'badge-in_progress', completed: 'badge-completed', cancelled: 'badge-cancelled' };
  const prioColors: Record<string, string> = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex gap-1 bg-white/[0.04] p-1 rounded-md border border-border-subtle">
          {[{k:'all',l:'全部'},{k:'pending',l:'待办'},{k:'in_progress',l:'进行中'},{k:'completed',l:'已完成'}].map(f => (
            <button key={f.k} onClick={()=>setFilter(f.k)} className={`px-3 py-1 text-sm rounded ${filter===f.k ? 'bg-surface text-text-primary shadow-sm':'text-text-secondary hover:text-text-primary'}`}>{f.l}</button>
          ))}
        </div>
        <button onClick={() => setFormVisible(!formVisible)} className="btn-primary text-xs">添加任务</button>
      </div>

      {formVisible && (
        <form onSubmit={handleSubmit} className="card p-4 space-y-3 border-accent">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="col-span-2"><label className="label">标题</label><input className="input-field" value={form.title} onChange={e=>setForm({...form, title: e.target.value})} required/></div>
            <div><label className="label">阶段 Phase</label><input type="number" min="1" className="input-field" value={form.phase} onChange={e=>setForm({...form, phase: e.target.value})} required/></div>
            <div><label className="label">优先级</label><select className="input-field" value={form.priority} onChange={e=>setForm({...form, priority: e.target.value})}><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select></div>
            <div className="col-span-4"><label className="label">描述</label><textarea className="input-field" value={form.description} onChange={e=>setForm({...form, description: e.target.value})} rows={2} /></div>
          </div>
          <div className="flex justify-end gap-2"><button type="button" onClick={()=>setFormVisible(false)} className="btn-ghost">取消</button><button type="submit" className="btn-primary text-xs">保存</button></div>
        </form>
      )}

      <div className="grid gap-3">
        {filteredTasks.length === 0 ? <p className="text-sm text-text-secondary text-center py-4">无符合条件的任务</p> :
          filteredTasks.map(t => (
            <div key={t.id} className="card p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-primary">{t.title}</span>
                  <span className={`badge ${statColors[t.status]||''}`}>{t.status}</span>
                  <span className={`badge ${prioColors[t.priority]||''}`}>{t.priority}</span>
                  <span className="text-xs text-text-tertiary ml-2">Phase {t.phase}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {t.status === 'pending' && <button onClick={()=>handleStatus(t.id, 'in_progress')} className="btn-ghost text-status-blue hover:bg-white/[0.04]">开始</button>}
                {t.status === 'in_progress' && <button onClick={()=>handleStatus(t.id, 'completed')} className="btn-ghost text-status-green hover:bg-white/[0.04]">完成</button>}
                {(t.status === 'pending' || t.status === 'in_progress') && <button onClick={()=>handleStatus(t.id, 'cancelled')} className="btn-ghost text-text-tertiary">取消</button>}
                <button onClick={()=>handleDelete(t.id)} className="btn-ghost text-status-red hover:bg-status-red/10">删除</button>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

function DecisionsTab({ projectId }: { projectId: string }) {
  const [decisions, setDecisions] = useState<TabDecision[]>([]);
  const [issues, setIssues] = useState<TabIssue[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [dFormOpen, setDFormOpen] = useState(false);
  const [dForm, setDForm] = useState({ title: '', description: '', reason: '' });
  
  const [iFormOpen, setIFormOpen] = useState(false);
  const [iForm, setIForm] = useState({ title: '', description: '', severity: 'medium' });

  const load = () => {
    Promise.all([
      api.get<{ decisions: TabDecision[] }>(`/projects/${projectId}/decisions`),
      api.get<{ issues: TabIssue[] }>(`/projects/${projectId}/issues`)
    ]).then(([d, i]) => { setDecisions(d.decisions||[]); setIssues(i.issues||[]); })
      .catch(console.error).finally(()=>setLoading(false));
  };
  useEffect(() => { load(); }, [projectId]);

  const submitDecision = async(e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/projects/${projectId}/decisions`, dForm).catch(()=>alert('添加失败'));
    setDForm({ title: '', description: '', reason: '' });
    setDFormOpen(false); load();
  };

  const submitIssue = async(e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/projects/${projectId}/issues`, iForm).catch(()=>alert('添加失败'));
    setIForm({ title: '', description: '', severity: 'medium' });
    setIFormOpen(false); load();
  };

  if (loading) return <div className="text-text-secondary animate-pulse text-sm">加载中...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fade-in">
      {/* Decisions Column */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b border-border-default pb-2">
          <h2 className="text-lg font-medium">技术决策</h2>
          <button onClick={()=>setDFormOpen(!dFormOpen)} className="btn-secondary text-xs">记录决策</button>
        </div>
        {dFormOpen && (
          <form onSubmit={submitDecision} className="card p-3 space-y-2 border-accent">
            <input className="input-field py-1 text-sm" placeholder="标题" value={dForm.title} onChange={e=>setDForm({...dForm,title:e.target.value})} required/>
            <textarea className="input-field py-1 text-sm" placeholder="具体描述" rows={2} value={dForm.description} onChange={e=>setDForm({...dForm,description:e.target.value})} required/>
            <input className="input-field py-1 text-sm" placeholder="原因/背景" value={dForm.reason} onChange={e=>setDForm({...dForm,reason:e.target.value})}/>
            <div className="flex justify-end gap-2"><button type="button" onClick={()=>setDFormOpen(false)} className="btn-ghost text-xs">取消</button><button type="submit" className="btn-primary text-xs px-2 py-1">保存</button></div>
          </form>
        )}
        <div className="space-y-3">
          {decisions.length===0 ? <p className="text-sm text-text-tertiary">无记录</p> : decisions.map(d => (
            <div key={d.id} className="card p-4 space-y-2">
              <div className="flex justify-between">
                <span className="font-medium text-text-primary">{d.title}</span>
                <span className={`badge ${d.status === 'accepted' ? 'badge-completed' : d.status === 'deprecated' ? 'badge-archived' : 'badge-pending'}`}>{d.status}</span>
              </div>
              <p className="text-sm text-text-secondary">{d.description}</p>
              {d.reason && <p className="text-xs text-text-tertiary mt-2 pt-2 border-t border-border-subtle">原因: {d.reason}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Issues Column */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b border-border-default pb-2">
          <h2 className="text-lg font-medium">遗留问题 (Open Issues)</h2>
          <button onClick={()=>setIFormOpen(!iFormOpen)} className="btn-secondary text-xs">登记问题</button>
        </div>
        {iFormOpen && (
          <form onSubmit={submitIssue} className="card p-3 space-y-2 border-accent">
            <input className="input-field py-1 text-sm" placeholder="标题" value={iForm.title} onChange={e=>setIForm({...iForm,title:e.target.value})} required/>
            <textarea className="input-field py-1 text-sm" placeholder="描述问题详情" rows={2} value={iForm.description} onChange={e=>setIForm({...iForm,description:e.target.value})}/>
            <select className="input-field py-1 text-sm" value={iForm.severity} onChange={e=>setIForm({...iForm,severity:e.target.value})}>
              <option value="blocker">Blocker (阻断)</option><option value="high">High (高)</option>
              <option value="medium">Medium (中)</option><option value="low">Low (低)</option>
            </select>
            <div className="flex justify-end gap-2"><button type="button" onClick={()=>setIFormOpen(false)} className="btn-ghost text-xs">取消</button><button type="submit" className="btn-primary text-xs px-2 py-1">保存</button></div>
          </form>
        )}
        <div className="space-y-3">
          {issues.length===0 ? <p className="text-sm text-text-tertiary">无记录</p> : issues.map(i => (
            <div key={i.id} className="card p-4 space-y-2">
              <div className="flex justify-between">
                <span className="font-medium text-text-primary">{i.title}</span>
                <span className={`badge ${i.severity === 'blocker' || i.severity === 'high' ? 'badge-cancelled' : 'badge-pending'}`}>{i.severity}</span>
              </div>
              <p className="text-sm text-text-secondary">{i.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SnapshotTab({ projectId }: { projectId: string }) {
  const [snapshot, setSnapshot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadLatest = () => {
    setLoading(true);
    api.get<{ snapshot: any }>(`/projects/${projectId}/snapshots/latest`)
      .then(d => setSnapshot(d.snapshot))
      .catch(() => setSnapshot(null)) // usually means 404 not found
      .finally(() => setLoading(false));
  };
  useEffect(() => { loadLatest(); }, [projectId]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const d = await api.post<{ snapshot: any }>(`/projects/${projectId}/snapshots`, {});
      setSnapshot(d.snapshot);
    } catch (e) {
      alert('生成快照失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = () => {
    if (!snapshot || !snapshot.content_markdown) return;
    const blob = new Blob([snapshot.content_markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-${projectId}-snapshot-v${snapshot.version}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 card p-5 border-border-default bg-white/[0.01]">
        <div>
          <h2 className="text-lg font-medium">上下文快照</h2>
          <p className="text-sm text-text-secondary mt-1">生成包含当前项目所有架构、契约、任务状态的 Markdown 快照文档，方便注入给新的 Agent 获取全量上下文。</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={handleGenerate} disabled={generating} className="btn-primary">
            {generating ? '生成中...' : '生成新快照'}
          </button>
          {snapshot && (
            <button onClick={handleExport} className="btn-secondary">
              下载为 .md
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-text-secondary animate-pulse text-sm">检查最新快照...</div>
      ) : snapshot ? (
        <div className="space-y-3">
          <div className="flex justify-between items-end">
            <h3 className="font-medium">最新快照内容</h3>
            <span className="text-xs text-text-tertiary">
              版本 v{snapshot.version} · 生成于 {new Date(snapshot.created_at).toLocaleString('zh-CN')}
            </span>
          </div>
          <div className="code-block max-h-[600px] overflow-y-auto text-xs leading-relaxed">
            {snapshot.content_markdown}
          </div>
        </div>
      ) : (
        <div className="text-text-tertiary text-sm p-4 text-center border border-dashed border-border-subtle rounded-md">
          该项目尚未生成任何快照
        </div>
      )}
    </div>
  );
}
