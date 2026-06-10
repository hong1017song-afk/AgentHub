# AgentHub 接入指令

在为你的项目接入 AgentHub 后，将其发送给 AI Coding Agent，让 Agent 理解协作流程。

替换 `{project_id}` 为你的实际项目 ID。

## 每次任务前

### 1. 获取项目上下文

```
curl http://localhost:3001/api/v1/projects/{project_id}/context
```

### 2. 获取 API 契约

```
curl http://localhost:3001/api/v1/projects/{project_id}/api-contracts
```

### 3. 获取你的任务

```
curl "http://localhost:3001/api/v1/projects/{project_id}/tasks?status=pending&agent_type=你的agent类型"
```

## 每次任务完成后

### 写入变更记录

```
curl -X POST http://localhost:3001/api/v1/projects/{project_id}/context/changes \
  -H 'Content-Type: application/json' \
  -d '{
    "agent_id": "你的agent_id",
    "summary": "简短描述你完成了什么",
    "changes": [
      {"file_path": "新建的文件路径", "change_type": "created", "description": "做了什么"},
      {"file_path": "修改的文件路径", "change_type": "modified", "description": "改了什么"}
    ]
  }'
```

### 更新任务状态

```
curl -X PATCH http://localhost:3001/api/v1/projects/{project_id}/tasks/{task_id} \
  -H 'Content-Type: application/json' \
  -d '{"status":"completed"}'
```

### 记录技术决策（如有）

```
curl -X POST http://localhost:3001/api/v1/projects/{project_id}/decisions \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "决策标题",
    "description": "决策内容",
    "reason": "为什么这么做"
  }'
```

### 生成快照

```
curl -X POST http://localhost:3001/api/v1/projects/{project_id}/snapshots
```

---

## 身份信息

- Agent 类型：`cursor` / `codex` / `claude-code` / `antigravity` / `custom`
- 你的 Agent ID：运行 `curl http://localhost:3001/api/v1/agents` 查看已注册列表
- 当前项目 ID：`{project_id}`（替换为实际值）
