import { query, queryOne, insert, execute } from '../db/connection';
import { Benchmark, Severity } from '../../shared/types';

interface BenchmarkDb {
  id: number;
  code: string;
  category: string;
  name: string;
  description?: string;
  expected_value: string;
  severity: string;
  version: string;
  created_at: string;
  updated_at: string;
}

function mapBenchmark(b: BenchmarkDb): Benchmark {
  return {
    id: b.id,
    code: b.code,
    category: b.category,
    name: b.name,
    description: b.description,
    expectedValue: b.expected_value,
    severity: b.severity as Severity,
    version: b.version,
    createdAt: b.created_at,
    updatedAt: b.updated_at,
  };
}

export function listBenchmarks(filters?: {
  category?: string;
  severity?: Severity;
  search?: string;
}): Benchmark[] {
  let sql = 'SELECT * FROM benchmarks WHERE 1=1';
  const params: unknown[] = [];

  if (filters?.category) {
    sql += ' AND category = ?';
    params.push(filters.category);
  }
  if (filters?.severity) {
    sql += ' AND severity = ?';
    params.push(filters.severity);
  }
  if (filters?.search) {
    sql += ' AND (code LIKE ? OR name LIKE ? OR description LIKE ?)';
    params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
  }

  sql += ' ORDER BY code';

  const benchmarks = query<BenchmarkDb>(sql, params);
  return benchmarks.map(mapBenchmark);
}

export function getBenchmarkById(id: number): Benchmark | null {
  const b = queryOne<BenchmarkDb>('SELECT * FROM benchmarks WHERE id = ?', [id]);
  return b ? mapBenchmark(b) : null;
}

export function getBenchmarkByCode(code: string): Benchmark | null {
  const b = queryOne<BenchmarkDb>('SELECT * FROM benchmarks WHERE code = ?', [code]);
  return b ? mapBenchmark(b) : null;
}

export function createBenchmark(data: {
  code: string;
  category: string;
  name: string;
  description?: string;
  expectedValue: string;
  severity: Severity;
  version?: string;
}): number {
  return insert(
    `INSERT INTO benchmarks (code, category, name, description, expected_value, severity, version)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.code, data.category, data.name, data.description || null, data.expectedValue, data.severity, data.version || '1.0']
  );
}

export function updateBenchmark(id: number, data: Partial<{
  code: string;
  category: string;
  name: string;
  description?: string;
  expectedValue: string;
  severity: Severity;
  version: string;
}>): number {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.code !== undefined) { fields.push('code = ?'); params.push(data.code); }
  if (data.category !== undefined) { fields.push('category = ?'); params.push(data.category); }
  if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
  if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
  if (data.expectedValue !== undefined) { fields.push('expected_value = ?'); params.push(data.expectedValue); }
  if (data.severity !== undefined) { fields.push('severity = ?'); params.push(data.severity); }
  if (data.version !== undefined) { fields.push('version = ?'); params.push(data.version); }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  return execute(
    `UPDATE benchmarks SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
}

export function deleteBenchmark(id: number): number {
  return execute('DELETE FROM benchmarks WHERE id = ?', [id]);
}

export function listCategories(): string[] {
  const result = query<{ category: string }>(
    'SELECT DISTINCT category FROM benchmarks ORDER BY category'
  );
  return result.map(r => r.category);
}

export function upsertBenchmark(data: {
  code: string;
  category: string;
  name: string;
  description?: string;
  expectedValue: string;
  severity: Severity;
  version?: string;
}): { id: number; created: boolean } {
  const existing = getBenchmarkByCode(data.code);
  if (existing) {
    updateBenchmark(existing.id, data);
    return { id: existing.id, created: false };
  } else {
    const id = createBenchmark(data);
    return { id, created: true };
  }
}
