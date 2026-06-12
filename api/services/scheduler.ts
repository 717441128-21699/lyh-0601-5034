import cron from 'node-cron';
import { createScanTask } from '../daos/scan.dao';
import { runScanTask } from './scan.service';
import { 
  getTicketsForEscalation, 
  getOverdueTickets, 
  updateTicket, 
  addTicketHistory 
} from '../daos/ticket.dao';
import { createReport, getDashboardStats } from '../daos/report.dao';
import { addLog } from '../daos/log.dao';
import { queryOne } from '../db/connection';
import { sendEscalationAlert, sendReminderAlert } from './notification.service';

const escalatedTickets = new Set<number>();
const lastReminderTime = new Map<number, number>();

export function startScheduler(): void {
  console.log('启动定时任务调度器...');

  cron.schedule('0 2 * * *', async () => {
    console.log('执行每日定时扫描任务...');
    try {
      const adminUser = await queryOne<{ id: number }>(
        "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
      );
      if (!adminUser) {
        console.error('未找到管理员用户，跳过定时扫描');
        return;
      }

      const taskId = createScanTask({
        name: `每日自动扫描 - ${new Date().toLocaleDateString()}`,
        type: 'scheduled',
        assetIds: [],
      });

      await runScanTask(taskId, adminUser.id);
      console.log('每日定时扫描任务完成');
    } catch (err) {
      console.error('每日定时扫描任务失败:', err);
    }
  }, {
    timezone: 'Asia/Shanghai',
  });

  cron.schedule('0 */4 * * *', async () => {
    console.log('检查超时工单并处理升级和催办...');
    try {
      const adminUser = await queryOne<{ id: number }>(
        "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
      );
      if (!adminUser) {
        console.error('未找到管理员用户，跳过超时处理');
        return;
      }

      const escalationTickets = getTicketsForEscalation();
      for (const ticket of escalationTickets) {
        if (escalatedTickets.has(ticket.id)) continue;

        const department = await queryOne<{ manager_id: number; manager_name: string }>(
          `SELECT d.manager_id, u.name as manager_name
           FROM assets a
           LEFT JOIN departments d ON a.department_id = d.id
           LEFT JOIN users u ON d.manager_id = u.id
           WHERE a.id = ?`,
          [ticket.assetId]
        );

        if (department?.manager_id) {
          updateTicket(ticket.id, { escalatedTo: department.manager_id });
          addTicketHistory({
            ticketId: ticket.id,
            action: '自动升级',
            userId: adminUser.id,
            comment: `工单超时未处理，已自动升级至部门主管 ${department.manager_name}`,
          });

          sendEscalationAlert({
            id: ticket.id,
            title: ticket.title,
            severity: ticket.severity,
            assetName: ticket.assetName,
            assignee: ticket.assignee,
            escalatedToName: department.manager_name,
          }).catch(console.error);

          escalatedTickets.add(ticket.id);
          console.log(`工单 #${ticket.id} 已升级至 ${department.manager_name}`);
        }
      }

      const overdueTickets = getOverdueTickets();
      const now = Date.now();
      for (const ticket of overdueTickets) {
        const lastReminder = lastReminderTime.get(ticket.id) || 0;
        if (now - lastReminder < 4 * 60 * 60 * 1000) continue;

        sendReminderAlert({
          id: ticket.id,
          title: ticket.title,
          severity: ticket.severity,
          assetName: ticket.assetName,
          deadline: ticket.deadline,
          assignee: ticket.assignee,
        }).catch(console.error);

        lastReminderTime.set(ticket.id, now);
        console.log(`已发送催办通知: 工单 #${ticket.id}`);
      }

      addLog({
        userId: adminUser.id,
        action: '定时检查超时工单',
        resourceType: 'system',
        resourceId: 0,
        details: `检查超时工单，升级 ${escalationTickets.length} 个，催办 ${overdueTickets.length} 个`,
      });
    } catch (err) {
      console.error('超时工单处理失败:', err);
    }
  }, {
    timezone: 'Asia/Shanghai',
  });

  cron.schedule('0 1 * * *', async () => {
    console.log('生成每日合规态势报告...');
    try {
      const adminUser = await queryOne<{ id: number }>(
        "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
      );
      if (!adminUser) {
        console.error('未找到管理员用户，跳过报告生成');
        return;
      }

      const stats = getDashboardStats();
      const today = new Date().toISOString().split('T')[0];
      const reportStatistics = {
        openTickets: stats.openTickets,
        avgResolutionTime: stats.avgResolutionTime,
        complianceTrend: stats.complianceTrend,
        severityDistribution: stats.severityDistribution,
      };

      createReport({
        type: 'daily',
        period: today,
        complianceRate: stats.complianceRate,
        totalAssets: stats.totalAssets,
        compliantAssets: Math.round(stats.totalAssets * stats.complianceRate / 100),
        statistics: JSON.stringify(reportStatistics),
        createdBy: adminUser.id,
      });

      addLog({
        userId: adminUser.id,
        action: '生成每日报告',
        resourceType: 'report',
        resourceId: 0,
        details: `自动生成每日合规态势报告，日期: ${today}，合规率: ${stats.complianceRate}%`,
      });

      console.log('每日合规态势报告生成完成');
    } catch (err) {
      console.error('每日合规态势报告生成失败:', err);
    }
  }, {
    timezone: 'Asia/Shanghai',
  });

  console.log('定时任务调度器已启动');
}

export function stopScheduler(): void {
  console.log('停止定时任务调度器...');
  cron.getTasks().forEach(task => task.stop());
  console.log('定时任务调度器已停止');
}
