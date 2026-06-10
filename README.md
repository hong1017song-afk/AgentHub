# AgentHub

多 Coding Agent 协作中枢 —— 让 Cursor、Codex、Claude Code、Antigravity 等多个 AI Coding Agent 在同一项目中协同工作，避免重复开发与上下文冲突。

## 问题背景

当你在一个项目中同时使用多个 AI Coding Agent（例如用 Cursor 写后端、用 Claude Code 写前端），每个 Agent 都只看到自己打开的那部分代码，它们互不知道对方做了什么修改、定了什么技术决策、遗留了什么问题。这导致：

-   Agent A 重写了 Agent B 刚完成的功能
-   技术选型不一致，代码风格冲突
-   每次切换 Agent 都需要手动同步上下文
-   无法追踪谁在什么时候改了哪些文件

**AgentHub 正是为解决这个问题而生的。**

## 核心能力

| 能力 | 说明 |
|------|------|
| **项目管理** | 创建、归档、搜索项目，维护技术栈信息 |
| **Agent 注册** | 记录每个接入的 Coding Agent 身份和活动历史 |
| **上下文同步** | 每个 Agent 任务前后自动读写项目上下文（文件变更、模块结构） |
| **API 契约管理** | 记录项目接口的方法、路径、调用方，防止接口冲突 |
| **数据模型管理** | 定义实体和实体关系，统一各 Agent 对数据层的理解 |
| **任务管理** | 分阶段创建任务，支持状态流转和依赖约束 |
| **决策日志** | 记录技术决策及原因，登记遗留问题（Open Issues） |
| **上下文快照** | 一键生成 Markdown 全量上下文，注入给新接入的 Agent 快速上手 |
| **全文搜索** | 跨项目搜索契约、实体、决策、任务 |
| **MCP 集成** | 通过 MCP Server 让支持 MCP 的 Agent 直接调用所有功能 |
| **Web 工作台** | 可视化界面管理项目、任务、契约、模型、快照 |

## 协作流程

```
你 (编排者)                     Agent A (Cursor)            Agent B (Claude Code)
    │                                │                              │
    ├─ 创建项目 ─────────────────────┤                              │
    ├─ 创建任务: "实现登录"           │                              │
    │   assigned=cursor               │                              │
    ├─ 创建任务: "实现仪表盘"         │                              │
    │   assigned=claude-code          │                              │
    │   depends_on: 登录任务  ────────┤                              │
    │                                │                              │
    │                          ├─ GET /context                 │
    │                          ├─ GET /tasks?status=pending     │
    │                          │   &agent_type=cursor           │
    │                          ├─ PATCH status=in_progress     │
    │                          ├─ 编写代码...                   │
    │                          ├─ POST /context/changes        │
    │                          ├─ PATCH status=completed       │
    │                                │                              │
    │                                │    ┌─ GET /context          │
    │                                │    ├─ GET /tasks?pending    │
    │                                │    ├─ PATCH in_progress     │
    │                                │    │  ✓ 依赖已满足          │
    │                                │    ├─ 编写代码...           │
    │                                │    ├─ POST /changes         │
    │                                │    └─ PATCH completed       │
    │                                │                              │
    └─ 查看进展 ── 所有变更集中记录 ──┘                              │
```

## 架构

```
┌──────────────────────────────────────────────────────┐
│                    Web 工作台 (Next.js 14)             │
│  首页  ·  项目管理  ·  智能体  ·  使用帮助              │
└────────────────────────┬─────────────────────────────┘
                         │ HTTP
┌────────────────────────▼─────────────────────────────┐
│               REST API (Fastify 4 :3001)              │
│  project · agent · context · api-contract · data-model│
│  task · decision · snapshot · search                  │
└────────────────────────┬─────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────┐
│              MCP Server (stdio)                        │
│  list_projects · get_project_context · get_tasks      │
│  write_changes · update_task_status · search_context  │
│  generate_snapshot · register_agent · ...             │
└────────────────────────┬─────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────┐
│            SQLite 数据库 (sql.js, WASM)                │
│            ~/.agent-hub/agent-hub.db                   │
└──────────────────────────────────────────────────────┘
```

## 项目结构

```
AgentHub/
├── packages/
│   ├── shared/           共享 TypeScript 类型
│   ├── backend/          Fastify 后端 REST API
│   │   └── src/modules/   project · agent · context
│   │                       api-contract · data-model
│   │                       task · decision · snapshot · search
│   ├── frontend/         Next.js Web 工作台
│   └── mcp-server/       MCP Server (stdio)
├── package.json
└── tsconfig.base.json
```

## 快速开始

### 环境要求

-   Node.js 20+
-   npm 9+

### 安装

```bash
git clone https://github.com/hong1017song-afk/AgentHub.git
cd AgentHub
npm install
```

### 启动

```bash
# 同时启动后端 + 前端 + MCP Server
npm run dev

# 或分别启动
npm run dev -w packages/backend     # http://localhost:3001
npm run dev -w packages/frontend    # http://localhost:3000
```

数据文件自动创建在 `~/.agent-hub/agent-hub.db`。

## REST API 参考

所有接口以 `/api/v1` 为前缀。

### 项目管理

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects` | 列出项目（支持 `?status=active\|archived`） |
| `POST` | `/projects` | 创建项目 |
| `GET` | `/projects/:id` | 获取项目详情 |
| `PATCH` | `/projects/:id` | 更新项目状态或信息 |
| `DELETE` | `/projects/:id` | 删除项目 |

### 上下文管理

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/context` | 获取完整上下文（含模块、任务、决策等） |
| `POST` | `/projects/:id/context/modules` | 添加模块 |
| `PUT` | `/projects/:id/context/modules/:moduleId` | 更新模块 |
| `POST` | `/projects/:id/context/changes` | **写入变更记录**（Agent 任务后必须调用） |

写入变更示例：

```bash
curl -X POST http://localhost:3001/api/v1/projects/{project_id}/context/changes \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "agent-codex",
    "summary": "实现了用户登录接口",
    "changes": [
      {"file_path": "src/auth/login.ts", "change_type": "created", "description": "新增登录接口"}
    ]
  }'
```

### 任务管理

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/tasks` | 列出任务（支持 `?status=` / `?phase=` / `?agent_type=`） |
| `POST` | `/projects/:id/tasks` | 创建任务 |
| `PATCH` | `/projects/:id/tasks/:taskId` | 更新任务状态 |
| `GET` | `/projects/:id/tasks/:taskId/dependencies` | 查看任务依赖 |
| `DELETE` | `/projects/:id/tasks/:taskId` | 删除任务 |

**任务状态流转：**

```
pending ──→ in_progress ──→ completed
    │             │
    └─────────────┴──→ cancelled
```

状态流转到 `in_progress` 或 `completed` 时，会自动检查所有依赖任务是否已完成，未满足返回 `400 DEPENDENCY_NOT_MET`。

### API 契约

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/api-contracts` | 列出接口契约 |
| `POST` | `/projects/:id/api-contracts` | 创建契约 |
| `PUT` | `/projects/:id/api-contracts/:contractId` | 更新契约 |
| `DELETE` | `/projects/:id/api-contracts/:contractId` | 删除契约 |

### 数据模型

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/data-models` | 列出实体和关系 |
| `POST` | `/projects/:id/data-models/entities` | 创建实体 |
| `PUT` | `/projects/:id/data-models/entities/:entityId` | 更新实体 |
| `DELETE` | `/projects/:id/data-models/entities/:entityId` | 删除实体 |

### 决策与问题

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/decisions` | 列出技术决策 |
| `POST` | `/projects/:id/decisions` | 记录技术决策 |
| `GET` | `/projects/:id/issues` | 列出遗留问题 |
| `POST` | `/projects/:id/issues` | 登记遗留问题 |

### 快照

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/projects/:id/snapshots/latest` | 获取最新快照 |
| `POST` | `/projects/:id/snapshots` | 生成新快照 |

### Agent 管理

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/agents` | 列出已注册 Agent 及活动统计 |
| `POST` | `/agents` | 注册新 Agent |

### 搜索

```bash
GET /api/v1/search?q=关键词&project_id=xxx&type=all
```

## MCP Server 集成

MCP Server 支持 stdio 传输协议，可被 Cursor、Claude 等 MCP 兼容的 Agent 直接调用。

### 配置

在 Agent 的 MCP 配置文件中添加：

```json
{
  "mcpServers": {
    "agent-hub": {
      "command": "npx",
      "args": ["tsx", "/绝对路径/packages/mcp-server/src/server.ts"],
      "env": {
        "BACKEND_URL": "http://localhost:3001"
      }
    }
  }
}
```

### 可用工具

| 工具 | 功能 |
|------|------|
| `list_projects` | 列出所有项目 |
| `get_project_context` | 获取项目完整上下文 |
| `get_api_contracts` | 查询 API 契约 |
| `get_data_models` | 查询数据模型 |
| `get_tasks` | 查询任务列表 |
| `get_decisions` | 查询技术决策 |
| `get_open_issues` | 查询遗留问题 |
| `get_snapshot` | 获取上下文快照 |
| `generate_snapshot` | 生成新快照 |
| `search_context` | 全文搜索 |
| `write_changes` | 写入变更摘要 |
| `update_task_status` | 更新任务状态 |
| `register_agent` | 注册新 Agent |

## Agent Rules 模板

让 Agent 自动遵循 AgentHub 同步流程，在项目根目录放置规则文件：

### Cursor (`.cursorrules`)

```
在每次编码任务前后，通过 AgentHub API 读写项目上下文。

任务前: GET /api/v1/projects/{project_id}/context
任务后: POST /api/v1/projects/{project_id}/context/changes
```

### Claude Code (`CLAUDE.md`)

```
# AgentHub 上下文规则

任务前: curl http://localhost:3001/api/v1/projects/{id}/context
任务后: curl -X POST .../context/changes -d '{"agent_id":"agent-claude-code",...}'
```

### Codex / Antigravity (`AGENTS.md`)

已内置于本项目根目录 `AGENTS.md`，可直接复制到其他项目使用。在 Web 工作台的项目管理页和帮助页可一键复制带真实 project_id 的提示词。

## 技术栈

| 层 | 技术 |
|-----|------|
| 前端 | Next.js 14 (App Router) + React 18 + Tailwind CSS |
| 后端 | Node.js 20+ + TypeScript 5 + Fastify 4 |
| 数据库 | SQLite (sql.js，纯 JS/WASM，零原生依赖) |
| 协议 | REST API (端口 3001) + MCP Server (stdio) |

## 可用 Agent ID

每个接入的 Agent 需使用唯一的 Agent ID 来标记变更来源：

| ID | Agent |
|----|-------|
| `agent-cursor` | Cursor IDE |
| `agent-codex` | Codex |
| `agent-claude-code` | Claude Code |
| `agent-antigravity` | Antigravity |
| `agent-custom` | 其他自定义 Agent |

可通过 `POST /api/v1/agents` 注册新的 Agent。

## License

MIT
