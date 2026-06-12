import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: Database | null = null;

const DB_PATH = path.join(process.cwd(), 'data', 'security_compliance.db');

function getPasswordHash(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export async function initDatabase(): Promise<Database> {
  if (db) {
    return db;
  }

  const SQL = await initSqlJs();
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  let existingData: Uint8Array | null = null;
  if (fs.existsSync(DB_PATH)) {
    existingData = fs.readFileSync(DB_PATH);
    db = new SQL.Database(existingData);
  } else {
    db = new SQL.Database();
  }

  const initSql = fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf8');
  db.exec(initSql);

  const userCount = db.exec('SELECT COUNT(*) as count FROM users')[0].values[0][0] as number;
  if (userCount === 0) {
    seedDatabase(db);
  }

  saveDatabase();

  return db;
}

function seedDatabase(db: Database): void {
  const pwdHash = getPasswordHash('admin123');

  db.run(`
    INSERT INTO departments (name) VALUES 
    ('信息技术部'),
    ('安全运维部'),
    ('财务部'),
    ('人力资源部')
  `);

  db.run(`
    INSERT INTO users (username, password_hash, name, role, department_id, email) VALUES 
    ('admin', ?, '系统管理员', 'admin', 2, 'admin@company.com'),
    ('engineer1', ?, '张运维', 'engineer', 2, 'zhangyw@company.com'),
    ('engineer2', ?, '李开发', 'engineer', 1, 'likf@company.com'),
    ('manager1', ?, '王主管', 'manager', 1, 'wangzg@company.com'),
    ('auditor1', ?, '赵审计', 'auditor', 3, 'zhaosj@company.com')
  `, [pwdHash, pwdHash, pwdHash, pwdHash, pwdHash]);

  db.run("UPDATE departments SET manager_id = 4 WHERE id = 1");
  db.run("UPDATE departments SET manager_id = 2 WHERE id = 2");

  db.run(`
    INSERT INTO benchmarks (code, category, name, description, expected_value, severity) VALUES 
    ('PWD-001', '口令策略', '密码最小长度', '用户密码最小长度要求', '>=8', 'high'),
    ('PWD-002', '口令策略', '密码复杂度', '密码必须包含大小写字母、数字、特殊字符中的三种', 'true', 'high'),
    ('PWD-003', '口令策略', '密码有效期', '密码最大有效期', '<=90', 'medium'),
    ('PWD-004', '口令策略', '登录失败锁定', '连续登录失败次数限制', '<=5', 'high'),
    ('PORT-001', '端口配置', '禁止开放危险端口', '禁止开放21、23等危险端口', 'none', 'high'),
    ('PORT-002', '端口配置', 'SSH端口修改', 'SSH默认端口22需修改', '!=22', 'medium'),
    ('PATCH-001', '补丁管理', '系统补丁更新', '系统安全补丁需在发布后30天内安装', '<=30', 'high'),
    ('PATCH-002', '补丁管理', '紧急补丁安装', '紧急级补丁需在7天内安装', '<=7', 'high'),
    ('AUTH-001', '认证管理', '启用多因素认证', '管理员账户需启用多因素认证', 'true', 'high'),
    ('AUTH-002', '认证管理', '会话超时', '用户会话超时时间', '<=30', 'medium'),
    ('LOG-001', '日志管理', '操作日志启用', '需启用操作审计日志', 'true', 'medium'),
    ('LOG-002', '日志管理', '日志留存时间', '操作日志留存时间', '>=180', 'low'),
    ('SVC-001', '服务管理', '禁用不必要服务', '禁用不必要的系统服务', 'minimal', 'low'),
    ('SVC-002', '服务管理', '防病毒软件', '安装并启用防病毒软件', 'running', 'medium')
  `);

  db.run(`
    INSERT INTO assets (name, type, ip, os, department_id, owner_id, group_name) VALUES 
    ('生产服务器01', 'server', '192.168.1.101', 'CentOS 7.9', 2, 2, '生产区'),
    ('生产服务器02', 'server', '192.168.1.102', 'Ubuntu 20.04', 2, 2, '生产区'),
    ('数据库服务器', 'server', '192.168.1.103', 'CentOS 8.2', 2, 3, '数据库区'),
    ('Web应用系统', 'application', '192.168.1.201', 'Java SpringBoot', 1, 3, '应用区'),
    ('ERP系统', 'application', '192.168.1.202', 'Java + Oracle', 1, 4, '应用区'),
    ('测试服务器01', 'server', '192.168.2.101', 'Windows Server 2019', 1, 2, '测试区'),
    ('测试服务器02', 'server', '192.168.2.102', 'Ubuntu 22.04', 1, 3, '测试区')
  `);

  db.run(`
    INSERT INTO notification_configs (type, enabled, webhook_url) VALUES 
    ('wecom_alert', 1, 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=demo'),
    ('email_notify', 1, NULL)
  `);

  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  db.run(`
    INSERT INTO scan_tasks (name, type, status, started_at, completed_at) VALUES 
    ('每日定时扫描 - ' || date(?, 'unixepoch'), 'scheduled', 'completed', ?, ?),
    ('每日定时扫描 - ' || date(?, 'unixepoch'), 'scheduled', 'completed', ?, ?),
    ('手动扫描 - 生产区', 'manual', 'completed', ?, ?)
  `, [
    twoDaysAgo.getTime() / 1000, twoDaysAgo.toISOString(), yesterday.toISOString(),
    yesterday.getTime() / 1000, yesterday.toISOString(), now.toISOString(),
    yesterday.toISOString(), now.toISOString()
  ]);

  for (let i = 1; i <= 3; i++) {
    for (let assetId = 1; assetId <= 7; assetId++) {
      for (let benchId = 1; benchId <= 14; benchId++) {
        const isCompliant = Math.random() > 0.35;
        const severity = ['high', 'medium', 'low'][benchId % 3] as string;
        db.run(`
          INSERT INTO scan_results (scan_task_id, asset_id, benchmark_id, actual_value, is_compliant, deviation_details)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [
          i, assetId, benchId,
          isCompliant ? null : (severity === 'high' ? '6' : 'non-compliant'),
          isCompliant ? 1 : 0,
          isCompliant ? null : '基准值不匹配，需要整改'
        ]);
      }
    }
  }

  const ticketData = [
    { title: '生产服务器01密码长度不符合要求', severity: 'high', assetId: 1, benchId: 1, assigneeId: 2, daysLeft: 0 },
    { title: '生产服务器01密码复杂度不达标', severity: 'high', assetId: 1, benchId: 2, assigneeId: 2, daysLeft: 1 },
    { title: '生产服务器02开放危险端口', severity: 'high', assetId: 2, benchId: 5, assigneeId: 2, daysLeft: 2 },
    { title: '数据库服务器SSH端口未修改', severity: 'medium', assetId: 3, benchId: 6, assigneeId: 3, daysLeft: 3 },
    { title: 'Web应用系统会话超时过长', severity: 'medium', assetId: 4, benchId: 10, assigneeId: 3, daysLeft: 4 },
    { title: 'ERP系统未启用操作日志', severity: 'medium', assetId: 5, benchId: 11, assigneeId: 4, daysLeft: 5 },
    { title: '测试服务器01日志留存时间不足', severity: 'low', assetId: 6, benchId: 12, assigneeId: 2, daysLeft: 6 },
    { title: '测试服务器02未安装防病毒软件', severity: 'medium', assetId: 7, benchId: 14, assigneeId: 3, daysLeft: 2 },
    { title: '生产服务器02未启用多因素认证', severity: 'high', assetId: 2, benchId: 9, assigneeId: 2, daysLeft: -1 },
    { title: '数据库服务器补丁更新超时', severity: 'high', assetId: 3, benchId: 7, assigneeId: 3, daysLeft: -2 },
  ];

  for (const t of ticketData) {
    const deadline = new Date(now.getTime() + t.daysLeft * 24 * 60 * 60 * 1000);
    const status = t.daysLeft < 0 ? 'pending' : (Math.random() > 0.5 ? 'processing' : 'pending');
    const priority = t.severity === 'high' ? 3 : (t.severity === 'medium' ? 2 : 1);
    const escalated = t.daysLeft < 0 ? 4 : null;

    db.run(`
      INSERT INTO tickets (title, description, severity, priority, status, asset_id, benchmark_id, assignee_id, escalated_to, deadline)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      t.title,
      `安全基准 ${t.benchId} 检查不通过，请立即整改`,
      t.severity,
      priority,
      status,
      t.assetId,
      t.benchId,
      t.assigneeId,
      escalated,
      deadline.toISOString()
    ]);
  }

  for (let i = 1; i <= 7; i++) {
    const nowTime = now.getTime() / 1000;
    const dayStart = new Date(now.getTime() - (i - 1) * 24 * 60 * 60 * 1000);
    const rate = 65 + Math.floor(Math.random() * 25);
    db.run(`
      INSERT INTO reports (type, period, compliance_rate, total_assets, compliant_assets, statistics, created_by)
      VALUES ('daily', date(?, 'unixepoch'), ?, 7, CAST(7 * ? / 100 AS INTEGER), '{}', 1)
    `, [dayStart.getTime() / 1000, rate, rate]);
  }

  for (let i = 1; i <= 20; i++) {
    const actions = [
      '用户登录', '创建资产', '修改资产', '删除资产',
      '创建扫描任务', '执行扫描', '处理工单', '关闭工单',
      '导入基准', '导出报告', '修改配置'
    ];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const userId = 1 + Math.floor(Math.random() * 5);
    const logTime = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000);

    db.run(`
      INSERT INTO operation_logs (user_id, action, resource_type, resource_id, details, ip, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      userId, action,
      ['asset', 'ticket', 'benchmark', 'report'][Math.floor(Math.random() * 4)],
      1 + Math.floor(Math.random() * 10),
      `执行操作: ${action}`,
      `192.168.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 255)}`,
      logTime.toISOString()
    ]);
  }

  console.log('数据库初始化完成，种子数据已插入');
}

export function saveDatabase(): void {
  if (!db) return;

  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

export function getDb(): Database {
  if (!db) {
    throw new Error('数据库未初始化');
  }
  return db;
}

export function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  const db = getDb();
  const result = db.exec(sql, params as (string | number | Buffer | null)[]);
  if (result.length === 0) return [];

  const columns = result[0].columns;
  const rows = result[0].values;

  return rows.map(row => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return obj as T;
  });
}

export function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | null {
  const results = query<T>(sql, params);
  return results.length > 0 ? results[0] : null;
}

export function execute(sql: string, params: unknown[] = []): number {
  const db = getDb();
  db.run(sql, params as (string | number | Buffer | null)[]);
  saveDatabase();
  return db.getRowsModified();
}

export function insert(sql: string, params: unknown[] = []): number {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.run(params as (string | number | Buffer | null)[]);
  saveDatabase();
  return db.lastInsertRowid as number;
}
