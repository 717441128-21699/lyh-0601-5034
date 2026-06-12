import { query, queryOne, insert, execute } from '../db/connection';
import { Asset, AssetType, AssetStatus } from '../../shared/types';

interface AssetDb {
  id: number;
  name: string;
  type: string;
  ip: string;
  os: string;
  department_id: number;
  owner_id: number;
  group_name?: string;
  status: string;
  last_scan_at?: string;
  created_at: string;
  updated_at: string;
  department: string;
  owner: string;
}

function mapAsset(asset: AssetDb): Asset {
  return {
    id: asset.id,
    name: asset.name,
    type: asset.type as AssetType,
    ip: asset.ip,
    os: asset.os,
    departmentId: asset.department_id,
    department: asset.department,
    departmentName: asset.department,
    ownerId: asset.owner_id,
    owner: asset.owner,
    groupName: asset.group_name,
    status: asset.status as AssetStatus,
    lastScanAt: asset.last_scan_at,
    createdAt: asset.created_at,
    updatedAt: asset.updated_at,
  };
}

export function listAssets(filters?: {
  type?: AssetType;
  departmentId?: number;
  status?: AssetStatus;
  search?: string;
}): Asset[] {
  let sql = `
    SELECT a.*, d.name as department, u.name as owner
    FROM assets a
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.owner_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (filters?.type) {
    sql += ' AND a.type = ?';
    params.push(filters.type);
  }
  if (filters?.departmentId) {
    sql += ' AND a.department_id = ?';
    params.push(filters.departmentId);
  }
  if (filters?.status) {
    sql += ' AND a.status = ?';
    params.push(filters.status);
  }
  if (filters?.search) {
    sql += ' AND (a.name LIKE ? OR a.ip LIKE ?)';
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  sql += ' ORDER BY a.id DESC';

  const assets = query<AssetDb>(sql, params);
  return assets.map(mapAsset);
}

export function getAssetById(id: number): Asset | null {
  const asset = queryOne<AssetDb>(
    `SELECT a.*, d.name as department, u.name as owner
     FROM assets a
     LEFT JOIN departments d ON a.department_id = d.id
     LEFT JOIN users u ON a.owner_id = u.id
     WHERE a.id = ?`,
    [id]
  );
  return asset ? mapAsset(asset) : null;
}

export function createAsset(data: {
  name: string;
  type: AssetType;
  ip: string;
  os?: string;
  departmentId: number;
  ownerId: number;
  groupName?: string;
}): number {
  return insert(
    `INSERT INTO assets (name, type, ip, os, department_id, owner_id, group_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.name, data.type, data.ip, data.os || null, data.departmentId, data.ownerId, data.groupName || null]
  );
}

export function updateAsset(id: number, data: Partial<{
  name: string;
  type: AssetType;
  ip: string;
  os?: string;
  departmentId: number;
  ownerId: number;
  groupName?: string;
  status: AssetStatus;
}>): number {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
  if (data.type !== undefined) { fields.push('type = ?'); params.push(data.type); }
  if (data.ip !== undefined) { fields.push('ip = ?'); params.push(data.ip); }
  if (data.os !== undefined) { fields.push('os = ?'); params.push(data.os); }
  if (data.departmentId !== undefined) { fields.push('department_id = ?'); params.push(data.departmentId); }
  if (data.ownerId !== undefined) { fields.push('owner_id = ?'); params.push(data.ownerId); }
  if (data.groupName !== undefined) { fields.push('group_name = ?'); params.push(data.groupName); }
  if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  return execute(
    `UPDATE assets SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
}

export function deleteAsset(id: number): number {
  return execute('DELETE FROM assets WHERE id = ?', [id]);
}

export function updateLastScanTime(assetId: number): number {
  return execute(
    'UPDATE assets SET last_scan_at = CURRENT_TIMESTAMP WHERE id = ?',
    [assetId]
  );
}
