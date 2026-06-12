import { query, insert } from '../db/connection';
import { OperationLog, NotificationConfig } from '../../shared/types';

interface OperationLogDb {
  id: number;
  user_id?: number;
  user_name?: string;
  action: string;
  resource_type?: string;
  resource_id?: number;
  details?: string;
  ip?: string;
  created_at: string;
}

interface NotificationConfigDb {
  id: number;
  type: string;
  enabled: number;
  webhook_url?: string;
  email_list?: string;
  created_at: string;
  updated_at: string;
}

export function listLogs(filters?: {
  userId?: number;
  action?: string;
  resourceType?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}): OperationLog[] {
  let sql = `
    SELECT ol.*, u.name as user_name
    FROM operation_logs ol
    LEFT JOIN users u ON ol.user_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (filters?.userId) {
    sql += ' AND ol.user_id = ?';
    params.push(filters.userId);
  }
  if (filters?.action) {
    sql += ' AND ol.action = ?';
    params.push(filters.action);
  }
  if (filters?.resourceType) {
    sql += ' AND ol.resource_type = ?';
    params.push(filters.resourceType);
  }
  if (filters?.startDate) {
    sql += ' AND DATE(ol.created_at) >= ?';
    params.push(filters.startDate);
  }
  if (filters?.endDate) {
    sql += ' AND DATE(ol.created_at) <= ?';
    params.push(filters.endDate);
  }
  if (filters?.search) {
    sql += ' AND (ol.action LIKE ? OR ol.details LIKE ? OR u.name LIKE ?)';
    params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
  }

  sql += ' ORDER BY ol.id DESC LIMIT 500';

  const logs = query<OperationLogDb>(sql, params);
  return logs.map(log => ({
    id: log.id,
    userId: log.user_id,
    userName: log.user_name,
    action: log.action,
    resourceType: log.resource_type,
    resourceId: log.resource_id,
    details: log.details,
    ip: log.ip,
    createdAt: log.created_at,
  }));
}

export function addLog(data: {
  userId?: number;
  action: string;
  resourceType?: string;
  resourceId?: number;
  details?: string;
  ip?: string;
}): number {
  return insert(
    `INSERT INTO operation_logs (user_id, action, resource_type, resource_id, details, ip)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.userId || null, data.action, data.resourceType || null, data.resourceId || null, data.details || null, data.ip || null]
  );
}

export function getHighRiskAlerts(): OperationLog[] {
  return listLogs().filter(log => 
    log.action.includes('高危') || 
    log.action.includes('升级') || 
    log.action.includes('紧急')
  ).slice(0, 20);
}

export function listNotificationConfigs(): NotificationConfig[] {
  const configs = query<NotificationConfigDb>('SELECT * FROM notification_configs ORDER BY id');
  return configs.map(c => ({
    id: c.id,
    type: c.type,
    enabled: c.enabled === 1,
    webhookUrl: c.webhook_url,
    emailList: c.email_list,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }));
}

export function updateNotificationConfig(id: number, data: {
  enabled?: boolean;
  webhookUrl?: string;
  emailList?: string;
}): number {
  const { execute } = require('../db/connection');
  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.enabled !== undefined) { fields.push('enabled = ?'); params.push(data.enabled ? 1 : 0); }
  if (data.webhookUrl !== undefined) { fields.push('webhook_url = ?'); params.push(data.webhookUrl); }
  if (data.emailList !== undefined) { fields.push('email_list = ?'); params.push(data.emailList); }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  return execute(
    `UPDATE notification_configs SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
}
