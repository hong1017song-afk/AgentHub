export interface Project {
    id: string;
    name: string;
    description: string;
    tech_stack: Record<string, string>;
    status: 'active' | 'archived';
    created_at: string;
    updated_at: string;
}
export interface Agent {
    id: string;
    name: string;
    type: 'cursor' | 'codex' | 'claude-code' | 'antigravity' | 'custom';
    description: string;
    created_at: string;
}
export interface AgentRun {
    id: string;
    agent_id: string;
    project_id: string;
    status: 'started' | 'completed' | 'failed';
    summary: string;
    started_at: string;
    ended_at: string | null;
}
export interface ProjectModule {
    id: string;
    project_id: string;
    name: string;
    type: 'frontend' | 'backend' | 'database' | 'devops' | 'fullstack';
    description: string;
    inputs: string[];
    outputs: string[];
    dependencies: string[];
    directories: string[];
    created_at: string;
    updated_at: string;
}
export interface FileChange {
    id: string;
    run_id: string;
    project_id: string;
    module_id: string | null;
    file_path: string;
    change_type: 'created' | 'modified' | 'deleted';
    description: string;
    created_at: string;
}
export interface ApiContract {
    id: string;
    project_id: string;
    name: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    request_schema: Record<string, unknown>;
    response_schema: Record<string, unknown>;
    error_codes: string[];
    caller: string;
    version: number;
    created_at: string;
    updated_at: string;
}
export interface EntityModel {
    id: string;
    project_id: string;
    name: string;
    description: string;
    created_at: string;
    updated_at: string;
}
export interface FieldDefinition {
    id: string;
    entity_id: string;
    name: string;
    field_type: string;
    constraints: string[];
    is_primary_key: number;
    is_foreign_key: number;
    fk_reference: string | null;
    order_index: number;
}
export interface EntityRelation {
    id: string;
    project_id: string;
    source_entity_id: string;
    target_entity_id: string;
    relation_type: 'one_to_one' | 'one_to_many' | 'many_to_many';
    description: string;
}
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TaskPriority = 'high' | 'medium' | 'low';
export interface Task {
    id: string;
    project_id: string;
    title: string;
    description: string;
    phase: number;
    status: TaskStatus;
    priority: TaskPriority;
    assigned_agent_type: string | null;
    assigned_agent_id: string | null;
    deliverables: string[];
    order_index: number;
}
export interface TaskDependency {
    id: string;
    task_id: string;
    depends_on_task_id: string;
}
export interface Decision {
    id: string;
    project_id: string;
    title: string;
    description: string;
    reason: string;
    impact: string;
    status: 'proposed' | 'accepted' | 'deprecated';
    created_at: string;
}
export interface OpenIssue {
    id: string;
    project_id: string;
    title: string;
    description: string;
    severity: 'blocker' | 'high' | 'medium' | 'low';
    resolved: number;
    created_at: string;
}
export interface Snapshot {
    id: string;
    project_id: string;
    version: number;
    content_json: string;
    content_markdown: string;
    created_at: string;
}
export interface ProjectFullContext {
    project: Project;
    modules: ProjectModule[];
    recent_changes: FileChange[];
    current_phase: number;
}
export interface AgentHubSnapshot {
    project_name: string;
    architecture: Record<string, string | string[] | Record<string, string>>;
    modules: ModuleSummary[];
    api_contracts: ApiContractSummary[];
    database_schema: DatabaseEntitySummary[];
    tasks: PhaseTasks[];
    decisions: DecisionSummary[];
    open_issues: OpenIssueSummary[];
}
export interface ModuleSummary {
    name: string;
    type: string;
    depends_on: string[];
    directory: string;
}
export interface ApiContractSummary {
    method: string;
    path: string;
    module: string;
}
export interface DatabaseEntitySummary {
    entity: string;
    fields: DatabaseFieldSummary[];
}
export interface DatabaseFieldSummary {
    name: string;
    type: string;
    pk?: boolean;
    fk?: string;
    unique?: boolean;
    not_null?: boolean;
    default?: string;
    nullable?: boolean;
}
export interface PhaseTasks {
    phase: number;
    tasks: TaskSummary[];
}
export interface TaskSummary {
    id: string;
    title: string;
    agent_type: string;
    priority: string;
    depends_on: string[];
}
export interface DecisionSummary {
    title: string;
    reason: string;
    status: string;
}
export interface OpenIssueSummary {
    title: string;
    severity: string;
    description: string;
}
export interface ApiError {
    error: {
        code: string;
        message: string;
    };
}
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
}
export interface SearchResult {
    type: 'project' | 'module' | 'api_contract' | 'entity' | 'decision' | 'task';
    id: string;
    title: string;
    excerpt: string;
    project_id: string;
    project_name: string;
}
export interface WriteChangesInput {
    agent_id: string;
    changes: {
        file_path: string;
        change_type: 'created' | 'modified' | 'deleted';
        module_id?: string;
        description?: string;
    }[];
    summary?: string;
    new_api_contracts?: Omit<ApiContract, 'id' | 'project_id' | 'version' | 'created_at' | 'updated_at'>[];
    modified_api_contracts?: Partial<ApiContract>[];
    new_data_tables?: string[];
    technical_decisions?: {
        title: string;
        reason: string;
        impact?: string;
    }[];
    open_issues?: {
        title: string;
        description: string;
        severity: 'blocker' | 'high' | 'medium' | 'low';
    }[];
    next_agent_must_know?: string;
}
//# sourceMappingURL=index.d.ts.map