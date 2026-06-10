export interface Migration {
  name: string;
  sql: string;
}

export interface RunResult {
  changes: number;
  lastInsertRowid: number | bigint;
}
