import { query, queryOne, insert, execute } from '../db/connection';
import { Ticket, TicketStatus, Severity, TicketHistory } from '../../shared/types';

interface TicketDb {
  id: number;
  title: string;
  description?: string;
  severity: string;
  priority: number;
  status: string;
  asset_id: number;
  benchmark_id: number;
  scan_result_id?: number;
  assignee_id: number;
  escalated_to?: number;
  deadline: string;
  resolution?: string;
  recheck_count: number;
  created_at: string;
  updated_at: string;
  closed_at?: string;
  asset_name: string;
  assignee: string;
  escalated_to_name?: string;
  benchmark_code: string;
  benchmark_name: string;
  benchmark_category: string;
  benchmark_expected_value: string;
}

interface TicketHistoryDb {
  id: number;
  ticket_id: number;
  action: string;
  user_id: number;
  user_name: string;
  comment?: string;
  created_at: string;
}

function mapTicket(t: TicketDb): Ticket {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    severity: t.severity as Severity,
    priority: t.priority,
    status: t.status as TicketStatus,
    assetId: t.asset_id,
    assetName: t.asset_name,
    benchmarkId: t.benchmark_id,
    benchmark: {
      id: t.benchmark_id,
      code: t.benchmark_code,
      name: t.benchmark_name,
      category: t.benchmark_category,
      expectedValue: t.benchmark_expected_value,
      severity: t.severity as Severity,
      version: '',
      createdAt: '',
      updatedAt: '',
    },
    scanResultId: t.scan_result_id,
    assigneeId: t.assignee_id,
    assignee: t.assignee,
    escalatedTo: t.escalated_to,
    escalatedToName: t.escalated_to_name,
    deadline: t.deadline,
    resolution: t.resolution,
    recheckCount: t.recheck_count,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    closedAt: t.closed_at,
  };
}

export function listTickets(filters?: {
  status?: TicketStatus;
  severity?: Severity;
  assigneeId?: number;
  assetId?: number;
  escalatedTo?: number;
  search?: string;
}): Ticket[] {
  let sql = `
    SELECT t.*,
      a.name as asset_name,
      u1.name as assignee,
      u2.name as escalated_to_name,
      b.code as benchmark_code, b.name as benchmark_name, b.category as benchmark_category, b.expected_value as benchmark_expected_value
    FROM tickets t
    LEFT JOIN assets a ON t.asset_id = a.id
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.escalated_to = u2.id
    LEFT JOIN benchmarks b ON t.benchmark_id = b.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (filters?.status) {
    sql += ' AND t.status = ?';
    params.push(filters.status);
  }
  if (filters?.severity) {
    sql += ' AND t.severity = ?';
    params.push(filters.severity);
  }
  if (filters?.assigneeId) {
    sql += ' AND t.assignee_id = ?';
    params.push(filters.assigneeId);
  }
  if (filters?.assetId) {
    sql += ' AND t.asset_id = ?';
    params.push(filters.assetId);
  }
  if (filters?.escalatedTo) {
    sql += ' AND t.escalated_to = ?';
    params.push(filters.escalatedTo);
  }
  if (filters?.search) {
    sql += ' AND (t.title LIKE ? OR t.description LIKE ?)';
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  sql += ` ORDER BY 
    CASE t.severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
    t.deadline ASC,
    t.id DESC`;

  const tickets = query<TicketDb>(sql, params);
  return tickets.map(mapTicket);
}

export function getTicketById(id: number): Ticket | null {
  const t = queryOne<TicketDb>(
    `SELECT t.*,
      a.name as asset_name,
      u1.name as assignee,
      u2.name as escalated_to_name,
      b.code as benchmark_code, b.name as benchmark_name, b.category as benchmark_category, b.expected_value as benchmark_expected_value
    FROM tickets t
    LEFT JOIN assets a ON t.asset_id = a.id
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.escalated_to = u2.id
    LEFT JOIN benchmarks b ON t.benchmark_id = b.id
    WHERE t.id = ?`,
    [id]
  );
  return t ? mapTicket(t) : null;
}

export function createTicket(data: {
  title: string;
  description?: string;
  severity: Severity;
  priority: number;
  assetId: number;
  benchmarkId: number;
  scanResultId?: number;
  assigneeId: number;
  deadline: string;
}): number {
  return insert(
    `INSERT INTO tickets (title, description, severity, priority, asset_id, benchmark_id, scan_result_id, assignee_id, deadline)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.title, data.description || null, data.severity, data.priority, data.assetId, data.benchmarkId, data.scanResultId || null, data.assigneeId, data.deadline]
  );
}

export function updateTicket(id: number, data: Partial<{
  title: string;
  description: string;
  status: TicketStatus;
  assigneeId: number;
  escalatedTo: number;
  resolution: string;
  recheckCount: number;
  priority: number;
}>): number {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.title !== undefined) { fields.push('title = ?'); params.push(data.title); }
  if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
  if (data.status !== undefined) {
    fields.push('status = ?');
    params.push(data.status);
    if (data.status === 'closed') {
      fields.push('closed_at = CURRENT_TIMESTAMP');
    }
  }
  if (data.assigneeId !== undefined) { fields.push('assignee_id = ?'); params.push(data.assigneeId); }
  if (data.escalatedTo !== undefined) { fields.push('escalated_to = ?'); params.push(data.escalatedTo); }
  if (data.resolution !== undefined) { fields.push('resolution = ?'); params.push(data.resolution); }
  if (data.recheckCount !== undefined) { fields.push('recheck_count = ?'); params.push(data.recheckCount); }
  if (data.priority !== undefined) { fields.push('priority = ?'); params.push(data.priority); }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  return execute(
    `UPDATE tickets SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
}

export function addTicketHistory(data: {
  ticketId: number;
  action: string;
  userId: number;
  comment?: string;
}): number {
  return insert(
    `INSERT INTO ticket_history (ticket_id, action, user_id, comment) VALUES (?, ?, ?, ?)`,
    [data.ticketId, data.action, data.userId, data.comment || null]
  );
}

export function getTicketHistory(ticketId: number): TicketHistory[] {
  const history = query<TicketHistoryDb>(
    `SELECT th.*, u.name as user_name
     FROM ticket_history th
     LEFT JOIN users u ON th.user_id = u.id
     WHERE th.ticket_id = ?
     ORDER BY th.id DESC`,
    [ticketId]
  );
  return history.map(h => ({
    id: h.id,
    ticketId: h.ticket_id,
    action: h.action,
    userId: h.user_id,
    userName: h.user_name,
    comment: h.comment,
    createdAt: h.created_at,
  }));
}

export function getOverdueTickets(): Ticket[] {
  return query<TicketDb>(
    `SELECT t.*,
      a.name as asset_name,
      u1.name as assignee,
      u2.name as escalated_to_name,
      b.code as benchmark_code, b.name as benchmark_name, b.category as benchmark_category, b.expected_value as benchmark_expected_value
    FROM tickets t
    LEFT JOIN assets a ON t.asset_id = a.id
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.escalated_to = u2.id
    LEFT JOIN benchmarks b ON t.benchmark_id = b.id
    WHERE t.status NOT IN ('closed') AND t.deadline < CURRENT_TIMESTAMP
    ORDER BY t.deadline ASC`
  ).map(mapTicket);
}

export function getTicketsForEscalation(): Ticket[] {
  return query<TicketDb>(
    `SELECT t.*,
      a.name as asset_name,
      u1.name as assignee,
      u2.name as escalated_to_name,
      b.code as benchmark_code, b.name as benchmark_name, b.category as benchmark_category, b.expected_value as benchmark_expected_value
    FROM tickets t
    LEFT JOIN assets a ON t.asset_id = a.id
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.escalated_to = u2.id
    LEFT JOIN benchmarks b ON t.benchmark_id = b.id
    LEFT JOIN departments d ON a.department_id = d.id
    WHERE t.status NOT IN ('closed') 
      AND t.deadline < CURRENT_TIMESTAMP 
      AND t.escalated_to IS NULL
      AND d.manager_id IS NOT NULL
    ORDER BY t.deadline ASC`
  ).map(mapTicket);
}

export function countOpenTicketsBySeverity(): { high: number; medium: number; low: number } {
  const result = queryOne<{ high: number; medium: number; low: number }>(
    `SELECT
      SUM(CASE WHEN severity = 'high' AND status NOT IN ('closed') THEN 1 ELSE 0 END) as high,
      SUM(CASE WHEN severity = 'medium' AND status NOT IN ('closed') THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN severity = 'low' AND status NOT IN ('closed') THEN 1 ELSE 0 END) as low
     FROM tickets`
  );
  return {
    high: result?.high || 0,
    medium: result?.medium || 0,
    low: result?.low || 0,
  };
}
