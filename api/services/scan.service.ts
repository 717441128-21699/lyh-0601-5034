import { listAssets } from '../daos/asset.dao';
import { listBenchmarks } from '../daos/benchmark.dao';
import { 
  createScanTask, 
  updateScanTaskStatus, 
  createScanResult, 
  getNonCompliantResults,
  getScanTaskById
} from '../daos/scan.dao';
import { createTicket, updateTicket } from '../daos/ticket.dao';
import { addLog } from '../daos/log.dao';
import { Severity } from '../../shared/types';
import { sendHighRiskAlert } from './notification.service';

const MOCK_VALUES: Record<string, string[]> = {
  '>=8': ['6', '7', '8', '9', '10'],
  'true': ['true', 'false'],
  '<=90': ['30', '60', '90', '120', '180'],
  '<=5': ['3', '5', '7', '10'],
  'none': ['none', '21', '23', '22'],
  '!=22': ['22', '2222', '2022', '2200'],
  '<=30': ['10', '25', '30', '45', '60'],
  '<=7': ['3', '7', '10', '15'],
  '>=180': ['90', '180', '365', '730'],
  'minimal': ['minimal', 'normal', 'full'],
  'running': ['running', 'stopped', 'disabled'],
};

function checkCompliance(expectedValue: string, actualValue: string): boolean {
  try {
    if (expectedValue === 'true') {
      return actualValue === 'true';
    }
    if (expectedValue === 'none') {
      return actualValue === 'none';
    }
    if (expectedValue === 'minimal') {
      return actualValue === 'minimal';
    }
    if (expectedValue === 'running') {
      return actualValue === 'running';
    }
    if (expectedValue.startsWith('>=')) {
      const threshold = parseInt(expectedValue.slice(2));
      return parseInt(actualValue) >= threshold;
    }
    if (expectedValue.startsWith('<=')) {
      const threshold = parseInt(expectedValue.slice(2));
      return parseInt(actualValue) <= threshold;
    }
    if (expectedValue.startsWith('!=')) {
      const value = expectedValue.slice(2);
      return actualValue !== value;
    }
    return expectedValue === actualValue;
  } catch {
    return Math.random() > 0.3;
  }
}

function getDeadline(severity: Severity): string {
  const now = new Date();
  const hours = severity === 'high' ? 24 : severity === 'medium' ? 72 : 168;
  now.setHours(now.getHours() + hours);
  return now.toISOString();
}

function getPriority(severity: Severity): number {
  return severity === 'high' ? 3 : severity === 'medium' ? 2 : 1;
}

export async function runScanTask(taskId: number, userId: number): Promise<void> {
  const task = getScanTaskById(taskId);
  if (!task) {
    throw new Error('扫描任务不存在');
  }

  updateScanTaskStatus(taskId, 'running', new Date().toISOString());

  const assets = listAssets();
  const benchmarks = listBenchmarks();
  const targetAssets = task.assetIds.length > 0 
    ? assets.filter(a => task.assetIds.includes(a.id))
    : assets;

  for (const asset of targetAssets) {
    for (const benchmark of benchmarks) {
      const possibleValues = MOCK_VALUES[benchmark.expectedValue] || ['compliant', 'non-compliant'];
      const actualValue = possibleValues[Math.floor(Math.random() * possibleValues.length)];
      const isCompliant = checkCompliance(benchmark.expectedValue, actualValue);

      createScanResult({
        scanTaskId: taskId,
        assetId: asset.id,
        benchmarkId: benchmark.id,
        actualValue: isCompliant ? null : actualValue,
        isCompliant,
        deviationDetails: isCompliant ? null : `期望值: ${benchmark.expectedValue}, 实际值: ${actualValue}`,
      });

      if (!isCompliant) {
        const deadline = getDeadline(benchmark.severity);
        const ticketId = createTicket({
          title: `${asset.name} - ${benchmark.name} 不符合安全基准`,
          description: `安全基准 ${benchmark.code} 检查不通过。期望值: ${benchmark.expectedValue}，实际值: ${actualValue}`,
          severity: benchmark.severity,
          priority: getPriority(benchmark.severity),
          assetId: asset.id,
          benchmarkId: benchmark.id,
          assigneeId: asset.ownerId,
          deadline,
        });

        if (benchmark.severity === 'high') {
          const ticket = {
            id: ticketId,
            title: `${asset.name} - ${benchmark.name} 不符合安全基准`,
            severity: benchmark.severity,
            assetName: asset.name,
            deadline,
            assignee: asset.owner,
          };
          sendHighRiskAlert(ticket).catch(console.error);
        }
      }
    }
  }

  updateScanTaskStatus(taskId, 'completed', undefined, new Date().toISOString());

  addLog({
    userId,
    action: '执行扫描任务',
    resourceType: 'scan_task',
    resourceId: taskId,
    details: `执行扫描任务: ${task.name}，共扫描 ${targetAssets.length} 个资产`,
  });
}

export async function createTicketsFromScanResults(scanTaskId: number, userId: number): Promise<number[]> {
  const nonCompliantResults = getNonCompliantResults(scanTaskId);
  const ticketIds: number[] = [];

  for (const result of nonCompliantResults) {
    if (!result.benchmark) continue;

    const existingTicket = await checkExistingTicket(result.assetId, result.benchmarkId);
    if (existingTicket) {
      updateTicket(existingTicket.id, { status: 'pending', priority: getPriority(result.benchmark.severity) });
      ticketIds.push(existingTicket.id);
      continue;
    }

    const ticketId = createTicket({
      title: `${result.assetName} - ${result.benchmark.name} 不符合安全基准`,
      description: result.deviationDetails || `安全基准检查不通过`,
      severity: result.benchmark.severity,
      priority: getPriority(result.benchmark.severity),
      assetId: result.assetId,
      benchmarkId: result.benchmarkId,
      scanResultId: result.id,
      assigneeId: 2,
      deadline: getDeadline(result.benchmark.severity),
    });

    ticketIds.push(ticketId);
  }

  addLog({
    userId,
    action: '扫描生成工单',
    resourceType: 'scan_task',
    resourceId: scanTaskId,
    details: `从扫描结果生成 ${ticketIds.length} 个整改工单`,
  });

  return ticketIds;
}

async function checkExistingTicket(assetId: number, benchmarkId: number): Promise<{ id: number } | null> {
  const { queryOne } = require('../db/connection');
  return queryOne(
    `SELECT id FROM tickets 
     WHERE asset_id = ? AND benchmark_id = ? AND status NOT IN ('closed')
     ORDER BY id DESC LIMIT 1`,
    [assetId, benchmarkId]
  );
}

export async function recheckTicket(ticketId: number, userId: number): Promise<boolean> {
  const { getTicketById, updateTicket, addTicketHistory } = require('../daos/ticket.dao');
  const ticket = getTicketById(ticketId);
  if (!ticket) {
    throw new Error('工单不存在');
  }

  const isCompliant = Math.random() > 0.4;

  if (isCompliant) {
    updateTicket(ticketId, { status: 'closed', resolution: '复检通过，问题已修复' });
    addTicketHistory({
      ticketId,
      action: '复检通过',
      userId,
      comment: '复检通过，工单已关闭',
    });
  } else {
    updateTicket(ticketId, { 
      status: 'rejected', 
      recheckCount: ticket.recheckCount + 1,
      priority: Math.min(ticket.priority + 1, 5),
    });
    addTicketHistory({
      ticketId,
      action: '复检不通过',
      userId,
      comment: '复检不通过，已退回并提升优先级',
    });
  }

  return isCompliant;
}
