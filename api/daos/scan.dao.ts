import { query, queryOne, insert, execute } from '../db/connection';
import { ScanTask, ScanResult, ScanStatus, Severity } from '../../shared/types';

interface ScanTaskDb {
  id: number;
  name: string;
  type: string;
  status: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  total: number;
  compliant: number;
  high: number;
  medium: number;
  low: number;
}

interface ScanResultDb {
  id: number;
  scan_task_id: number;
  asset_id: number;
  asset_name: string;
  benchmark_id: number;
  actual_value?: string;
  is_compliant: number;
  deviation_details?: string;
  created_at: string;
  benchmark_code: string;
  benchmark_name: string;
  benchmark_severity: string;
  benchmark_category: string;
  benchmark_expected_value: string;
}

export function listScanTasks(): ScanTask[] {
  const tasks = query<ScanTaskDb>(
    `SELECT st.*,
      COUNT(sr.id) as total,
      SUM(CASE WHEN sr.is_compliant = 1 THEN 1 ELSE 0 END) as compliant,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'high' THEN 1 ELSE 0 END) as high,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'low' THEN 1 ELSE 0 END) as low
     FROM scan_tasks st
     LEFT JOIN scan_results sr ON st.id = sr.scan_task_id
     LEFT JOIN benchmarks b ON sr.benchmark_id = b.id
     GROUP BY st.id
     ORDER BY st.id DESC`
  );

  const assetIdsMap = getScanTaskAssetIds();

  return tasks.map(task => ({
    id: task.id,
    name: task.name,
    type: task.type as 'manual' | 'scheduled',
    status: task.status as ScanStatus,
    assetIds: assetIdsMap[task.id] || [],
    startedAt: task.started_at,
    completedAt: task.completed_at,
    resultCount: {
      total: task.total || 0,
      compliant: task.compliant || 0,
      high: task.high || 0,
      medium: task.medium || 0,
      low: task.low || 0,
    },
    createdAt: task.created_at,
  }));
}

function getScanTaskAssetIds(): Record<number, number[]> {
  const rows = query<{ scan_task_id: number; asset_id: number }>(
    'SELECT scan_task_id, asset_id FROM scan_task_assets'
  );
  const map: Record<number, number[]> = {};
  rows.forEach(row => {
    if (!map[row.scan_task_id]) {
      map[row.scan_task_id] = [];
    }
    map[row.scan_task_id].push(row.asset_id);
  });
  return map;
}

export function getScanTaskById(id: number): ScanTask | null {
  const task = queryOne<ScanTaskDb>(
    `SELECT st.*,
      COUNT(sr.id) as total,
      SUM(CASE WHEN sr.is_compliant = 1 THEN 1 ELSE 0 END) as compliant,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'high' THEN 1 ELSE 0 END) as high,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN sr.is_compliant = 0 AND b.severity = 'low' THEN 1 ELSE 0 END) as low
     FROM scan_tasks st
     LEFT JOIN scan_results sr ON st.id = sr.scan_task_id
     LEFT JOIN benchmarks b ON sr.benchmark_id = b.id
     WHERE st.id = ?
     GROUP BY st.id`,
    [id]
  );

  if (!task) return null;

  const assetIds = query<{ asset_id: number }>(
    'SELECT asset_id FROM scan_task_assets WHERE scan_task_id = ?',
    [id]
  ).map(r => r.asset_id);

  return {
    id: task.id,
    name: task.name,
    type: task.type as 'manual' | 'scheduled',
    status: task.status as ScanStatus,
    assetIds,
    startedAt: task.started_at,
    completedAt: task.completed_at,
    resultCount: {
      total: task.total || 0,
      compliant: task.compliant || 0,
      high: task.high || 0,
      medium: task.medium || 0,
      low: task.low || 0,
    },
    createdAt: task.created_at,
  };
}

export function createScanTask(data: {
  name: string;
  type: 'manual' | 'scheduled';
  assetIds: number[];
}): number {
  const taskId = insert(
    `INSERT INTO scan_tasks (name, type, status) VALUES (?, ?, 'pending')`,
    [data.name, data.type]
  );

  for (const assetId of data.assetIds) {
    execute(
      'INSERT INTO scan_task_assets (scan_task_id, asset_id) VALUES (?, ?)',
      [taskId, assetId]
    );
  }

  return taskId;
}

export function updateScanTaskStatus(id: number, status: ScanStatus, startedAt?: string, completedAt?: string): number {
  const fields: string[] = ['status = ?'];
  const params: unknown[] = [status];

  if (startedAt) {
    fields.push('started_at = ?');
    params.push(startedAt);
  }
  if (completedAt) {
    fields.push('completed_at = ?');
    params.push(completedAt);
  }

  params.push(id);

  return execute(
    `UPDATE scan_tasks SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
}

export function createScanResult(data: {
  scanTaskId: number;
  assetId: number;
  benchmarkId: number;
  actualValue?: string;
  isCompliant: boolean;
  deviationDetails?: string;
}): number {
  return insert(
    `INSERT INTO scan_results (scan_task_id, asset_id, benchmark_id, actual_value, is_compliant, deviation_details)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.scanTaskId, data.assetId, data.benchmarkId, data.actualValue || null, data.isCompliant ? 1 : 0, data.deviationDetails || null]
  );
}

export function getScanResults(scanTaskId: number, filters?: {
  isCompliant?: boolean;
  severity?: Severity;
}): ScanResult[] {
  let sql = `
    SELECT sr.*, a.name as asset_name,
      b.code as benchmark_code, b.name as benchmark_name, b.severity as benchmark_severity,
      b.category as benchmark_category, b.expected_value as benchmark_expected_value
    FROM scan_results sr
    LEFT JOIN assets a ON sr.asset_id = a.id
    LEFT JOIN benchmarks b ON sr.benchmark_id = b.id
    WHERE sr.scan_task_id = ?
  `;
  const params: unknown[] = [scanTaskId];

  if (filters?.isCompliant !== undefined) {
    sql += ' AND sr.is_compliant = ?';
    params.push(filters.isCompliant ? 1 : 0);
  }
  if (filters?.severity) {
    sql += ' AND b.severity = ?';
    params.push(filters.severity);
  }

  sql += ' ORDER BY b.severity, a.name';

  const results = query<ScanResultDb>(sql, params);
  return results.map(r => ({
    id: r.id,
    scanTaskId: r.scan_task_id,
    assetId: r.asset_id,
    assetName: r.asset_name,
    benchmarkId: r.benchmark_id,
    benchmark: {
      id: r.benchmark_id,
      code: r.benchmark_code,
      name: r.benchmark_name,
      category: r.benchmark_category,
      expectedValue: r.benchmark_expected_value,
      severity: r.benchmark_severity as Severity,
      version: '',
      createdAt: '',
      updatedAt: '',
    },
    actualValue: r.actual_value,
    isCompliant: r.is_compliant === 1,
    deviationDetails: r.deviation_details,
    createdAt: r.created_at,
  }));
}

export function getNonCompliantResults(scanTaskId: number): ScanResult[] {
  return getScanResults(scanTaskId, { isCompliant: false });
}
