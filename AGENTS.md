# AgentHub - 多 Coding Agent 协作中枢

## 项目概述

AgentHub 是一个本地优先的多 Coding Agent 协作中枢，用于记录、同步和检索项目开发上下文。

### 目标
让不同 AI Coding Agent（Cursor、Codex、Claude Code、Antigravity 等）在同一个项目中协同工作，避免重复开发和冲突。

## 技术栈

| 层 | 技术 |
|-----|------|
| 前端 | Next.js 14 (App Router) + React 18 + Tailwind CSS |
| 后端 | Node.js 20+ + TypeScript 5.x + Fastify 4.x |
| 数据库 | SQLite (sql.js，纯 JS/WASM，无需原生编译) |
| 接口 | REST API (端口 3001) + MCP Server (stdio) |

## 项目结构

```
AgentHub/
├── packages/
│   ├── shared/          # 共享 TypeScript 类型定义
│   ├── backend/         # Fastify 后端 (REST API)
│   │   └── src/
│   │       ├── dal/           # 数据访问层 (database.ts)
│   │       ├── middleware/    # 错误处理中间件
│   │       └── modules/       # 业务模块
│   │           ├── project/        # 项目管理
│   │           ├── agent/          # Agent 注册
│   │           ├── context/        # 上下文存储
│   │           ├── api-contract/   # API 契约管理
│   │           ├── data-model/     # 数据模型管理
│   │           ├── task/           # 任务管理
│   │           ├── decision/       # 决策日志
│   │           ├── snapshot/       # Snapshot 生成
│   │           └── search/         # 全文搜索
│   ├── frontend/        # Next.js Web UI
│   └── mcp-server/      # MCP Server (Agent 工具调用)
├── package.json         # Monorepo 根配置
└── tsconfig.base.json   # 共享 TypeScript 配置
```

## 快速开始

### 安装依赖
```bash
npm install
```

### 启动开发环境
```bash
# 同时启动后端 + 前端
npm run dev

# 或分别启动
npm run dev -w packages/backend   # http://localhost:3001
npm run dev -w packages/frontend  # http://localhost:3000
```

### 构建
```bash
npm run build -w packages/shared
npm run build -w packages/backend
npm run build -w packages/frontend
```

## API 文档

所有 API 以 `/api/v1` 为前缀。

### 项目管理
- `GET    /api/v1/projects` - 列出项目
- `POST   /api/v1/projects` - 创建项目
- `GET    /api/v1/projects/:id` - 获取项目详情
- `PATCH  /api/v1/projects/:id` - 更新项目
- `DELETE /api/v1/projects/:id` - 删除项目

### Agent 管理
- `GET  /api/v1/agents` - 列出 Agent
- `POST /api/v1/agents` - 注册 Agent

### 上下文管理
- `GET  /api/v1/projects/:id/context` - 获取项目上下文
- `POST /api/v1/projects/:id/context/modules` - 添加模块
- `PUT  /api/v1/projects/:id/context/modules/:moduleId` - 更新模块
- `POST /api/v1/projects/:id/context/changes` - 写入变更记录

### API 契约
- `GET    /api/v1/projects/:id/api-contracts` - 列出契约
- `POST   /api/v1/projects/:id/api-contracts` - 创建契约
- `PUT    /api/v1/projects/:id/api-contracts/:contractId` - 更新契约
- `DELETE /api/v1/projects/:id/api-contracts/:contractId` - 删除契约

### 数据模型
- `GET    /api/v1/projects/:id/data-models` - 列出实体
- `POST   /api/v1/projects/:id/data-models/entities` - 创建实体
- `PUT    /api/v1/projects/:id/data-models/entities/:entityId` - 更新实体
- `DELETE /api/v1/projects/:id/data-models/entities/:entityId` - 删除实体

### 任务管理
- `GET   /api/v1/projects/:id/tasks` - 列出任务
- `POST  /api/v1/projects/:id/tasks` - 创建任务
- `PATCH /api/v1/projects/:id/tasks/:taskId` - 更新任务状态
- `DELETE /api/v1/projects/:id/tasks/:taskId` - 删除任务

### 决策日志
- `GET  /api/v1/projects/:id/decisions` - 列出决策
- `POST /api/v1/projects/:id/decisions` - 创建决策
- `GET  /api/v1/projects/:id/issues` - 列出未解决问题
- `POST /api/v1/projects/:id/issues` - 创建问题

### Snapshot
- `GET  /api/v1/projects/:id/snapshots/latest` - 获取最新快照
- `POST /api/v1/projects/:id/snapshots` - 生成快照

### 搜索
- `GET /api/v1/search?q=keyword` - 全文搜索

## 数据存储

- SQLite 数据库：`~/.agent-hub/agent-hub.db`
- 数据目录：`~/.agent-hub/`

## MCP 工具

MCP Server 暴露以下工具供 Coding Agent 调用：

| 工具名 | 功能 |
|--------|------|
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
| `register_agent` | 注册 Agent |
